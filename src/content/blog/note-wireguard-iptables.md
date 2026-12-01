---
title: OCI WireGuardのiptables設定つまづきメモ
description: OCI WireGuard構築で発生した問題の解決をメモ
author: RiiiM
tags: [Tech]
pubDate: '2026-12-02'
---

OCIのVMでWireGuardを構築していたが、接続の失敗があったのでトラシューメモ

`wg-quick up` は通ったのでいいのかと思っていたが、接続後にcurlを叩くとDNS解決が失敗

答えから先に書くとiptablesのデフォルトでREJECTされていた

| 問題                  | 原因                               |
| ------------------- | -------------------------------- |
| WireGuardのハンドシェイク失敗 | INPUTチェーンでUDP 51820が拒否      |
| VPN経由の通信・DNS失敗      | FORWARDチェーンでWireGuard-VNIC間の転送が拒否 |

## INPUT許可

vmにsshし`ping 1.1.1.1`が失敗、
なのでDNSサーバー自体の問題ではなく、VPNサーバーを通過できていない

まずパケットはWireGuradで転送処理されているか?
接続履歴をみる

```bash
$ sudo wg show
```

接続したことあれば `latest handshake` が出るみたいだが出ておらず

ハンドシェイクに至ってなかった

設定見直したがそこではなさそう

今回はFWやNATをiptablesですすめていたので(ufwのほうが自分は馴染みあるのだが)
ちょいとiptablesに触れる

iptabalesにはパケット制御のルールがあるが

テーブル → チェーン → ルール という階層構造になっているらしい

- テーブル：何をするか
- チェーン：いつ処理するか
- ルール：具体的ルール

```mermaid
flowchart TD
    A["iptables"] --> B["filter テーブル"]
    A --> C["nat テーブル"]
    A --> D["mangle テーブル"]
    A --> E["raw テーブル"]

    B --> F["INPUT"]
    B --> G["FORWARD"]
    B --> H["OUTPUT"]

    C --> I["PREROUTING"]
    C --> J["INPUT"]
    C --> K["OUTPUT"]
    C --> L["POSTROUTING"]

    F --> M["ルール1"]
    F --> N["ルール2"]
    F --> O["ルール3"]
    O --> P["ACCEPT / REJECT / DROP"]
```

まあこれを踏まえて確認

サーバーのINPUTチェーン

```bash
$ sudo iptables -L INPUT -n -v --line-numbers
Chain INPUT (policy ACCEPT)
num  target  prot  source       destination
...
5    REJECT  all   0.0.0.0/0    0.0.0.0/0
```

REJECTルールはあるがWireguardの使うUDP 51820を許可するルールがないので追加

```bash
sudo iptables -I INPUT 5 -p udp --dport 51820 -j ACCEPT
```

INPUTチェーンの5番目に挿入, UDP 51820 を対象に,  許可

これでハンドシェイクが成功した

## FORWARD許可

しかしcurlを叩くとまたDNS解決が失敗
まだ抜けられていない

WireGuardでは主にfilter テーブルの FORWARD チェーンと、nat テーブルの POSTROUTING チェーンを使うらしい

FORWARDをみる

```bash
$ sudo iptables -L FORWARD -n -v --line-numbers
Chain FORWARD (policy ACCEPT)
num  target  prot  source       destination
...
REJECT     all    0.0.0.0/0    0.0.0.0/0
```

拒否。

WireGuardでクライアントから暗号化通信を受け取った後、復号されたパケットは `wg0` に入る
インターネットは今回 `ens3` に紐づいていた

ここの転送を入れる

```
sudo iptables -I FORWARD 1 -i wg0 -o ens3 -j ACCEPT
```

1番目ルールで wg0 -> ens3 を許可

```
sudo iptables -I FORWARD 2 -i ens3 -o wg0 \
  -m conntrack --ctstate RELATED,ESTABLISHED \
  -j ACCEPT
```

2番目ルールで ens3 -> wg0 を許可

増えたフラグについて conntrackをつかって既存通信にのみパケット転送を許可している

> [!note] 
> conntrackはLinux カーネルが「今どんな通信が行われているか」を記録する仕組みらしい

これで応答が返るようになり、解消した

## POSTROUTINGでのIP変換

実際に送信元IPをVMのものにする変換ルールも必要
nat テーブルの POSTROUTING チェーンに追加

しかしこれはWireGuardが起動時の追加と停止時の削除を勝手にやってくれるみたい

```bash
# 起動時
iptables -t nat -A POSTROUTING -o ens3 -j MASQUERADE
```

起動中はすべての通信がens3(GW側)を通る時に送信元IPがマスカレードされる

```
MASQUERADE  all  --  0.0.0.0/0  0.0.0.0/0  out ens3
```

## 設定永続化

iptablesで追加したルールは、OS再起動で消える可能性があるので保存

```
sudo netfilter-persistent save
```



## 流れ

iptablesのパケット評価を図にして終わる


クライアント(Mac) -> インターネット

```mermaid
flowchart LR
    subgraph MAC["Mac"]
        direction TB
        D["WireGuardで暗号化"]
        D
    end

    subgraph OCI["OCI VM"]
        direction TB

        ENS["ens3<br/>UDPパケット受信"]

        subgraph WG["WireGuard"]
            direction TB
            E["UDP 51820で受信"]
            F["パケットを復号"]
            G["wg0"]
            E --> F --> G
        end

        subgraph FW["iptables / Linuxネットワーク"]
            direction TB
            H["INPUT<br/>UDP 51820許可"]
            I["FORWARD<br/>wg0 → ens3許可"]
            J["POSTROUTING<br/>MASQUERADE"]
        end

        ENS --> H --> E
        G --> I --> J
        OUT["ens3"]
        J --> OUT
    end

    subgraph NET["Internet"]
        direction TB
        K["接続先サーバー"]
    end

    D -->|"暗号化UDP"| ENS
    OUT --> K
```

戻り

```mermaid
flowchart LR
    subgraph NET["Internet"]
        direction TB
        K["接続先サーバー"]
    end

    subgraph OCI["OCI VM"]
        direction TB

        ENS["ens3"]

        subgraph FW["iptables / Linuxネットワーク"]
            direction TB
            H["PREROUTING<br/>NAT逆変換"]
            I["FORWARD<br/>ens3 → wg0許可"]
        end

        subgraph WG["WireGuard"]
            direction TB
            G["wg0"]
            F["パケットを暗号化"]
            E["UDP 51820で送信"]
            G --> F --> E
        end

        OUT["ens3"]
        ENS --> H --> I --> G
        E --> OUT
    end

    subgraph MAC["Mac"]
        direction TB
        D["WireGuardで復号"]
        D
    end

    K --> ENS
    OUT -->|"暗号化UDP"| D
```
