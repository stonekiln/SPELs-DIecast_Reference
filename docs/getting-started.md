---
title: Getting Started（導入手順と最小サンプル）
description: Unity 6 (6000.3) への OpenUPM / Git URL 導入手順、scopedRegistries、R3.Unity の扱い、ProjectSettings、Basic サンプル。
---

# Getting Started（導入手順と最小サンプル）

このページでは、新規または既存の **Unity 6（`6000.3` 以降）** プロジェクトへ `SPELs-DIecast`（`0.6.1+`）を導入し、最小のスコープ・イベント・`Mold` 生成を動かすまでの手順を説明します。

---

## 動作要件と依存パッケージ

| 項目 | バージョン / パッケージID | 備考 |
|---|---|---|
| **Unity** | **`6000.3` 以降**（Unity 6） | `package.json` の最小対応バージョン |
| **VContainer** | `jp.hadashikick.vcontainer`: **`1.18.0`** | OpenUPM（`scopedRegistries`）経由で自動解決 |
| **R3 (Core)** | `org.nuget.r3`: **`1.3.1`** | OpenUPM（`scopedRegistries`）経由で自動解決 |
| **Unity UI Module** | `com.unity.modules.ui`: **`1.0.0`** | Unity 標準組み込みモジュール |
| **R3.Unity（任意）** | `com.cysharp.r3`（本体非依存） | **下記注記を参照（必要な場合のみ利用者が追加）** |
| **Input System（任意）** | `com.unity.inputsystem`（`1.0.0+`） | 導入時のみ `DIECAST_INPUT_SYSTEM` 連携が有効化 |

::: warning `R3.Unity`（`com.cysharp.r3`）に関する重要な注意
`SPELs-DIecast` 本体（`DIecast.Runtime`）は純粋な `org.nuget.r3` のみを使用しており、**`R3.Unity`（`com.cysharp.r3`）を依存関係に含めていません**。

利用者側のコードで `Observable.EveryUpdate()`、Unity のフレーム・時間プロバイダ基準の `Observable.Interval` / `ThrottleFirst`、`ObservableEventTrigger`、`MonoBehaviour` 拡張などの **Unity 固有 R3 演算子を使う場合は、プロジェクト側で別途 `com.cysharp.r3` を追加してください**（OpenUPM の `com.cysharp` スコープ、または `https://github.com/Cysharp/R3.git?path=src/R3.Unity/Assets/R3.Unity`）。
:::

---

## 1. UPM でのインストール（`Packages/manifest.json`）

標準の導入方法は **OpenUPM** です。プロジェクトの `Packages/manifest.json` に、OpenUPM の **`scopedRegistries`** と **`com.stonekiln.spels-diecast` の版** を追記します。`VContainer` と `R3` も、同じレジストリから自動解決されます。

```json
{
  "dependencies": {
    "com.stonekiln.spels-diecast": "1.0.0"
  },
  "scopedRegistries": [
    {
      "name": "OpenUPM",
      "url": "https://package.openupm.com",
      "scopes": [
        "com.stonekiln",
        "org.nuget",
        "jp.hadashikick.vcontainer",
        "com.cysharp"
      ]
    }
  ]
}
```

- `com.stonekiln` のスコープは `SPELs-DIecast` 自体用、`org.nuget`（`R3`）・`jp.hadashikick.vcontainer`・`com.cysharp` は依存用です。
- Unity Editor では、**Edit > Project Settings > Package Manager** の Scoped Registries に同じ内容を登録し、**Window > Package Manager > Packages: My Registries** から `SPELs-DIecast` を Install しても導入できます。
- OpenUPM を使えない場合は、Git URL でも導入できます（下記）。

### Git URL から導入する

```json
"com.stonekiln.spels-diecast": "https://github.com/stonekiln/SPELs-DIecast.git?path=Packages/com.stonekiln.spels-diecast#1.0.0"
```

- リポジトリ `stonekiln/SPELs-DIecast` は Public のため認証設定なしで取得できます。`scopedRegistries` は上と同じもの（`com.stonekiln` は不要）が要ります。
- `?path=Packages/com.stonekiln.spels-diecast#<tag>`（先頭スラッシュ付きの `?path=/Packages/com.stonekiln.spels-diecast#<tag>` も同様に有効）でパッケージディレクトリとバージョンタグを指定します。
- **Window > Package Manager > `+` > Install package from git URL...** に同じ Git URL を貼り付けて導入することもできます。

### 参照先の選び方と更新手順

本番開発や再現性が必要な環境では、**版を固定すること（OpenUPM の `"1.0.0"`、または Git URL の `#1.0.0`）を推奨**します。

| 指定方法 | 例 | 特徴と更新方法 |
|---|---|---|
| **OpenUPM（推奨）** | `"1.0.0"` | 版が固定され、チーム全員で同一版を再現できる。新しい版が出ると **Packages: My Registries** に表示され、**Update** で更新できる。 |
| **Git URL のタグ固定** | `#1.0.0` | OpenUPM を使えないときの代替。更新時は `manifest.json` のタグ番号を書き換える。 |
| **ブランチ指定** | `#main` | Unity が初回解決時のコミットハッシュを `Packages/packages-lock.json` に固定するため、自動で追従し続けるわけではない。更新時は Package Manager から Update するか、`packages-lock.json` の該当ブロックを削除して再解決させる。 |
| **コミット固定** | `#cc5c909` | 特定コミットの検証・不具合再現用。 |

バージョンを更新した際、事前生成データの再生成が要る版（「再生成が必要」「再ベイクが必要」と記載された版、例: `0.3.0` や `0.5.0`）を跨いだ場合は、対象シーンを開いてメニューの **SPELs-DIecast > Rebuild open scenes** を実行し、更新された Prefab・カタログ・シーンを保存してコミットしてください。

---

## 2. プロジェクト設定とフォルダ構成

### Mold 配置フォルダ（`PrefabRoot`）と生成物フォルダ（`GeneratedRoot`）

| 項目 | パス | 変更可否 | バージョン管理（Git） |
|---|---|---|---|
| **Mold 配置フォルダ**（`MoldSettings.PrefabRoot`） | 既定: **`Assets/DIecastMolds`** | **変更可**（**Edit > Project Settings > SPELs-DIecast** または `ProjectSettings/SPELs-DIecast.json`） | コミットする（設定変更時は `ProjectSettings/SPELs-DIecast.json` もコミット） |
| **事前生成カタログ**（`MoldBaker.GeneratedRoot`） | 固定: **`Assets/SPELs-DIecast/Generated`** | **変更不可（固定）** | **必ずコミットする**（シーンから `Catalog_<SceneGUID>.asset` が参照されるため） |

Mold 配置フォルダを既定値から変更した場合、`ProjectSettings/SPELs-DIecast.json` に次の形式で保存されます（既定の `Assets/DIecastMolds` に戻すと設定ファイルは自動削除されます）。

```json
{
    "prefabRoot": "Assets/MyApp/Molds"
}
```

::: tip `.gitignore` の注意点
プロジェクトの `.gitignore` で `Assets/*` のように `Assets` 直下を一括除外している場合は、`!/Assets/SPELs-DIecast/`（および `!/Assets/DIecastMolds/`）を除外例外として追加し、生成カタログがコミット漏れにならないようにしてください。
:::

### 導入直後に確認する2つの Unity 設定

1. **Enter Play Mode Settings の `Reload Scene` を有効にする**
   - **Edit > Project Settings > Editor > Enter Play Mode Settings** を有効にしている場合、**`Reload Scene` に必ずチェックを入れてください**（`Disable Scene Reload` 状態では再生前ガード `MoldPlayGuard` が起動を停止します）。`Reload Domain` のオン・オフは任意です。
2. **`VContainerSettings` の `Root Lifetime Scope` を空欄（`None`）にする**
   - プロジェクト内に `VContainerSettings` アセットがある場合、`Root Lifetime Scope` 欄に `SPELs-DIecast` の `RootLifetimeScope` を設定しないでください。SPELs-DIecast は各シーンの事前生成データ（`MoldSceneBootstrap`）から `RootLifetimeScope` を自動構築するため、手動設定されていると静的検査でエラーになります。

---

## 3. 最小サンプル（`Samples~/Basic`）を動かす

Package Manager の **SPELs-DIecast > Samples > Basic > Import** から最小サンプルを取り込めます。このサンプルは4つの C# ファイルで構成され、引数 `Greeting` を渡して `Mold` から個体を1つ生成し、個体スコープ内の `EventPort<GreetEvent>` でメッセージを送受信します。

### ① イベントと DI インストーラの定義（`HelloEvents.cs`）

すべてのイベントは `EventObject` を継承する不変 `record` として定義し、`IContainerBuilder.RegisterEvent<TEvent>()` でスコープに登録します。

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace DIecast.Samples.Basic
{
    /// <summary>あいさつを知らせるイベントメッセージ。すべてのイベントは EventObject を継承する record にする。</summary>
    public record GreetEvent(string Message) : EventObject;

    /// <summary>Hello スコープで使うイベントを DI に登録する。</summary>
    public class HelloEventInstaller : IInstaller
    {
        public void Install(IContainerBuilder builder)
        {
            builder.RegisterEvent<GreetEvent>();
        }
    }
}
```

### ② Mold のスコープ型の定義（`HelloLifetime.cs`）

`LifetimeObject` を継承して個体の DI スコープを定義します。生成時に外部から受け取る引数の型は `[MoldArgument(typeof(T))]` で宣言します。

```csharp
using DIecast.Prefabs;
using DIecast.Scopes;

namespace DIecast.Samples.Basic
{
    [MoldArgument(typeof(Greeting))]
    public class HelloLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
            installer.Install<HelloEventInstaller>();
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<HelloGreeter>();
        }
    }
}
```

### ③ スコープ内部品での注入とイベント購読（`HelloGreeter.cs`）

スコープ内の `MonoBehaviour` は `ISubscriberComponent` などのライフサイクルインターフェースを実装し、`Injection` で依存と生成時引数を受け取り、`Subscribe` で購読を `context.Lifetime`（`UsageLifetime`）に紐づけます。

```csharp
using DIecast.Events;
using DIecast.Lifetimes;
using DIecast.Scopes;
using R3;
using UnityEngine;

namespace DIecast.Samples.Basic
{
    public sealed record Greeting(string Name);

    public class HelloGreeter : MonoBehaviour, ISubscriberComponent
    {
        EventPort<GreetEvent> greetEvents;
        Greeting greeting;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out greetEvents);
            resolver.Inject(out greeting);
        }

        public void Subscribe(SubscriptionContext context)
        {
            greetEvents.Subscribe(greet => Debug.Log(greet.Message)).AddTo(context.Lifetime);
            greetEvents.OnNext(new GreetEvent("Hello, " + greeting.Name));
        }
    }
}
```

### ④ Spawner と `Factory` による生成（`HelloSpawner.cs`）

生成元の `MonoBehaviour` に `ILifetimeSpawner` を実装し、`[Mold("論理パス")]` を付けた `Factory<TDelegate>`（プール再利用する場合は `PooledFactory<TDelegate>`）を `SpawnConfigure` でバインドします。

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace DIecast.Samples.Basic
{
    public class HelloSpawner : MonoBehaviour, ILifetimeSpawner
    {
        // 論理パスは Mold 配置フォルダ（既定: Assets/DIecastMolds）からの拡張子なし相対パス
        [Mold("Samples/Hello")]
        Factory<Action<Greeting>> hello;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out hello);
        }

        void Start()
        {
            hello.Spawn(new Greeting("SPELs-DIecast"));
        }
    }
}
```

### Prefab とシーンのセットアップ手順

1. Mold 配置フォルダ（既定: `Assets/DIecastMolds`）配下に `Samples/Hello.prefab` を作成します（フルパス: `Assets/DIecastMolds/Samples/Hello.prefab`）。
2. `Hello.prefab` の子に空の `GameObject` を作成し、`HelloGreeter` コンポーネントをアタッチして保存します。
3. Prefab インポート時の自動処理（または **SPELs-DIecast > Rebuild open scenes**）により、`Hello.prefab` のルートに `MoldMetadata` が自動付与されます。`Hello.prefab` のルートを選択し、`MoldMetadata` の **スコープ型** プルダウンから `HelloLifetime` を選択して保存します。
4. シーンを作成して保存し、シーン内の空の `GameObject` に `HelloSpawner` をアタッチしてシーンを保存します。
5. **Play** ボタンを押すと、再生直前にシーンのカタログ生成と静的検証が自動実行され、Console に `Hello, SPELs-DIecast` と出力されます。

---

## 次のステップ

- **`Mold` の命名理由と2種類の `Lifetime` の境界を理解する** → **[Core Concepts](/concepts)**
- **スコープ構築と `Factory` / `PooledFactory` の詳細仕様を見る** → **[Scopes & Ownership](/scopes)** / **[Prefabs, Molds & Preview](/prefabs-and-molds)**
