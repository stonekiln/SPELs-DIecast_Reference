---
title: Legacy（1.0.0 より前の情報）
description: 正式版 1.0.0 より前（0.x）の移行情報。0.4.x 以前の API の書き換え表と、0.3.0〜0.6.1 の確認事項。
---

# Legacy（1.0.0 より前の情報）

正式版は **`1.0.0`** です。このページには、それより前の版（`0.x`）から更新する場合にだけ必要な情報をまとめています。`1.0.0` 以降を新しく導入する場合は、読む必要はありません。

0.x 時点の変更履歴の全文は、[0.6.1 タグの CHANGELOG.md](https://github.com/stonekiln/SPELs-DIecast/blob/0.6.1/Packages/com.stonekiln.spels-diecast/CHANGELOG.md) にあります。

---

## 1. 0.x の版ごとの確認事項

| 版 | 確認・移行内容 | 保存形式 / 再生成 |
|---|---|---|
| **`0.6.0`〜`0.6.1`** | Prefab 内での `Mold` 入れ子禁止（`0.6.0`）、配置時非シリアライズ引数検査（`0.6.1`）。サブ Prefab は `PrefabRoot` 外へ移動。 | `5` |
| **`0.4.x` → `0.5.0`** | 下記 §2 の API 書き換え後、**Rebuild open scenes** を実行。 | `5`（**要再生成**） |
| **`0.3.0`〜`0.3.1`** | スコープ型を `MoldMetadata` へ移設（`0.3.0`）、既定フォルダを `Assets/DIecastMolds` へ変更（`0.3.1`）。 | `4` → `5`（**要再生成**） |

---

## 2. `0.4.x` 以前 → `0.5.0+`（`1.x`）API 書き換え表

| 項目 | 旧 API（廃止） | 現行 API（`0.5.0+` / `1.1+`） |
|---|---|---|
| 戻り値なし Factory | `ActionFactory` / `ActionFactory<T1..T3>` | `Factory<Action>` / `Factory<Action<T1..T3>>` |
| 戻り値あり Factory | `Factory<TResult>` / `Factory<T1..T3, TResult>` | `Factory<Func<TResult>>` / `Factory<Func<T1..T3, TResult>>` |
| プール再利用 Factory | `Factory<...>` + `builder.RegisterPooled(n).Inject(out f)` | `PooledFactory<TDelegate>` + `builder.Register().Inject(out f, maxRetained: n)` |
| スコープ型指定 | `builder.Register<TScope>()` | Prefab の `MoldMetadata` で選択しコード側は `builder.Register()` のみ |
| 使用終了要求 | `ReleaseRequest` / `hub.Release` | `EndRequest` / `hub.End` |
