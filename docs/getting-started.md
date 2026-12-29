---
title: Getting Started（導入手順と最小サンプル）
description: Unity 6 (6000.3+) への OpenUPM 導入（1.4+）、Git URL 代替、導入直後の確認事項、Basic サンプルの実行手順。
---

# Getting Started（導入手順と最小サンプル）

DI やイベントが初めての場合は、先に **[はじめに（事前知識と設計思想）](/introduction)** を読むと、このページの内容が理解しやすくなります。

このページでは、**Unity 6（`6000.3` 以降）** プロジェクトへ `SPELs-DIecast`（`1.4+`）を導入し、最小サンプル（`Samples~/Basic`）を動かして Console に出力するまでの手順を説明します。

---

## 1. インストール（OpenUPM 標準）

`SPELs-DIecast` 本体は **OpenUPM** から導入するのが標準です。依存する `VContainer 1.19.0` と `R3 1.3.1` も、同じレジストリから自動で導入されます。

### 1.1 Unity Editor の UI から入れる場合

1. **Edit > Project Settings > Package Manager** を開き、**Scoped Registries** の **+** を押して、次の値を入力して **Save**（または **Apply**）します。

   | 項目 | 値 |
   |---|---|
   | Name | `OpenUPM` |
   | URL | `https://package.openupm.com` |
   | Scope(s) | `com.stonekiln` / `org.nuget` / `jp.hadashikick.vcontainer` / `com.cysharp`（4 つを 1 つずつ追加） |

2. **Window > Package Manager** を開き、左上のドロップダウンを **Packages: My Registries** に切り替えます。
3. 一覧の **SPELs-DIecast** を選び、版（`1.4.0`）を確かめて **Install** を押します。VContainer と R3 は自動で一緒に入ります。
4. 導入が終わると、Package Manager の **In Project** に `SPELs-DIecast` と、依存の `VContainer`、`R3` が並びます。コンパイルエラーが出ていなければ完了です。

<details>
<summary>manifest.json で確認・直接編集する場合</summary>

UI の操作をすると、プロジェクトの `Packages/manifest.json` に次の内容が書き込まれます。**導入できているかの確認**に使えます。UI を使わずに、既存の `dependencies` を残したままこの内容を直接追記しても、同じ結果になります。

```json
{
  "dependencies": {
    "com.stonekiln.spels-diecast": "1.4.0"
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

- `scopes` の 4 つのうち 1 つでも欠けると、依存パッケージが見つからず導入に失敗します。
- 版を上げるときは、`dependencies` の版番号（`1.4.0`）を新しい版に書き換えるか、Package Manager の **Update** を使います。

</details>

### 1.2 Git URL から導入する場合（OpenUPM を使えない環境向け）

OpenUPM に接続できない環境では、Git URL から入れます。**Scoped Registries（`org.nuget` / `jp.hadashikick.vcontainer` / `com.cysharp`）の登録は、この場合も必要です**（依存パッケージの取得に使うため）。

1. 上の 1.1 の手順 1 と同じ画面で、Scoped Registries を登録します（`com.stonekiln` は不要です）。
2. **Window > Package Manager** の左上の **+** > **Install package from git URL** に、次の URL を貼り付けて **Install** します。

```text
https://github.com/stonekiln/SPELs-DIecast.git?path=/Packages/com.stonekiln.spels-diecast#1.4.0
```

- 末尾の `#1.4.0` がタグ（版）の指定です。**タグを固定する**ことを推奨します。`#main` を指定しても、Unity は `Packages/packages-lock.json` にコミットのハッシュを固定するので、自動では追従しません。
- `manifest.json` に直接書く場合は、`dependencies` に `"com.stonekiln.spels-diecast": "<上の URL>"` を追加します。

### 1.3 動作要件・依存パッケージの詳細

| 項目 | バージョン / パッケージID | 備考 |
|---|---|---|
| Unity | `6000.3` 以降（Unity 6） | 最小対応バージョン |
| VContainer | `jp.hadashikick.vcontainer`: `1.19.0` | OpenUPM で自動導入 |
| R3 (Core) | `org.nuget.r3`: `1.3.1` | OpenUPM で自動導入 |
| Unity UI Module | `com.unity.modules.ui`: `1.0.0` | Unity 標準の組み込み |

必要な場合だけ追加するパッケージ:

- **`R3.Unity`（`com.cysharp.r3`）**: `SPELs-DIecast` 本体は `org.nuget.r3` だけを使い、`com.cysharp.r3` には依存しません。自分のコードで `Observable.EveryUpdate()` や、フレーム基準の `Observable.Interval` などを使う場合は、別途追加してください。
- **Input System（`com.unity.inputsystem >= 1.0.0`）**: 導入されている場合だけ、Input System 連携（実験的）が有効になります。

---

## 2. 導入直後に確認する3つのポイント（詰まり防止）

1. **Enter Play Mode Settings の `Reload Scene` を有効にする**
   - **Edit > Project Settings > Editor > Enter Play Mode Settings** を使っている場合、**`Reload Scene` にチェックを入れてください**（無効だと Play 開始前にガードで停止します）。`Reload Domain` のオン・オフは任意です。
2. **`VContainerSettings` に SPELs の `RootLifetimeScope` を指定しない**
   - `VContainerSettings` アセットがある場合、`Root Lifetime Scope` 欄に **SPELs-DIecast の `RootLifetimeScope`** を設定しないでください（SPELs が各シーン起動時に自動構築するため検査でエラーになります）。※既存の VContainer プロジェクトで使っている独自の Root Lifetime Scope を削除する必要はありません。
3. **`IsExternalInit` の重複定義エラーが出た場合**
   - SPELs-DIecast は `record` 型のために `System.Runtime.CompilerServices.IsExternalInit` を同梱しています。プロジェクト内や他パッケージに同名の `public` 定義があり `CS0433` 等の競合エラーが出た場合は、プロジェクト側の重複定義を削除してください。

### フォルダ構成と Git 管理

| 項目 | パス | 変更可否 | Git 管理 |
|---|---|---|---|
| **Mold 配置フォルダ** | 既定: `Assets/DIecastMolds` | **変更可**（**Edit > Project Settings > SPELs-DIecast**） | コミットする（変更時は `ProjectSettings/SPELs-DIecast.json` もコミット） |
| **事前生成カタログ** | 既定: `Assets/SPELs-DIecast/Generated` | **変更可**（`1.2.0+`、`generatedRoot`） | **必ずコミットする**（シーンから参照される） |

::: tip `.gitignore` の注意点
`Assets/*` のように `Assets` 直下を一括除外しているプロジェクトでは、`!/Assets/SPELs-DIecast/` と `!/Assets/DIecastMolds/` を例外に追加してください（置き場所を変えた場合は、その場所に合わせます）。
:::

---

## 3. 最小サンプル（`Samples~/Basic`）を動かす

### 推奨するフォルダ構成：依存性の一覧を 1 か所にまとめる

SPELs-DIecast では、**「どのスコープに、どのイベントとサービスがあるか」が一目で分かるフォルダ**を 1 つ作り、そこにスコープ型・イベント・Installer をまとめる構成を推奨します。ここでは、このフォルダを仮に `DependencyConfig` と呼びます（名前は自由です）。

```text
Assets/
├─ DIecastMolds/                    Mold の Prefab（Mold 配置フォルダ。既定の場所）
│   └─ Samples/
│       └─ Hello.prefab
└─ Scripts/
    ├─ DependencyConfig/            依存性の一覧（スコープごとにフォルダを分ける）
    │   └─ Hello/                   Hello スコープ
    │       ├─ HelloLifetime.cs     スコープ型（Mold に設定する LifetimeObject 派生クラス）
    │       └─ Event/
    │           └─ HelloEvents.cs   イベントの record と、それを登録する Installer
    └─ Game/                        ゲームの部品（MonoBehaviour）
        ├─ HelloGreeter.cs          スコープ内の部品
        └─ HelloSpawner.cs          Mold を生成する Spawner
```

- **`DependencyConfig/<スコープ名>/`**: そのスコープの「依存の一覧」です。スコープ型を開けば何を登録しているかが分かり、`Event/` を見れば、そのスコープで流れるイベントが分かります。
- **`Game/`**: イベントを送ったり、購読したりする部品です。どのイベントを使えるかは、`DependencyConfig` を見れば分かります。
- スコープの種類が増えたら、`DependencyConfig/Enemy/`、`DependencyConfig/Hud/` のように、スコープごとにフォルダを足します。

以降の説明は、この構成に沿って進めます。

### 動かす手順

1. **Package Manager** で **SPELs-DIecast > Samples > Basic > Import** を実行します。4 つのスクリプトが入ります。
2. 上の構成に合わせて、`HelloEvents.cs` と `HelloLifetime.cs` を `DependencyConfig/Hello/` 側へ移動します（Unity の Project ウィンドウでドラッグすれば `.meta` も一緒に動きます）。
3. `Assets/DIecastMolds/Samples/Hello.prefab` を作成します。ルートの `MoldMetadata` の **Scope type** で `HelloLifetime` を選び、子の空の `GameObject` に `HelloGreeter` を付けます。
4. シーンの適当なオブジェクトに `HelloSpawner` を付けます。
5. **SPELs-DIecast > Rebuild open scenes** を実行して、シーンを保存します（Play を開始したときにも自動で実行されます）。
6. Play モードを開始し、Console に `Hello, SPELs-DIecast` が出力されれば完了です。

以下は、4 つのファイルの中身と役割です。

### ① イベントと Installer（`DependencyConfig/Hello/Event/HelloEvents.cs`）

すべてのイベントは、`EventObject` を継承する不変の `record` として定義します。`IContainerBuilder.RegisterEvent<TEvent>()` で、スコープにイベントの通り道（`EventPort<T>`）を登録します。

```csharp
using DIecast.Events;
using VContainer;
using VContainer.Unity;

namespace DIecast.Samples.Basic
{
    /// <summary>あいさつを知らせるイベント。すべてのイベントは EventObject を継承する record にする。</summary>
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

### ② スコープ型（`DependencyConfig/Hello/HelloLifetime.cs`）

`LifetimeObject` を継承して、個体のスコープを定義します。生成時に外から受け取る引数の型は、`[MoldArgument(typeof(T))]` で宣言します。`Install` で Installer を、`Register` でスコープ内の部品を登録します。**このファイルを開けば、スコープの中身が一覧できます。**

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

### ③ スコープ内の部品：注入とイベント購読（`Game/HelloGreeter.cs`）

スコープ内の `MonoBehaviour` は `ISubscriberComponent` を実装します。`Injection` で依存と生成時の引数を受け取り、`Subscribe` でイベントの購読を `context.Lifetime` に登録します。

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
            // 購読は AddTo(context.Lifetime) で登録する。個体が終了すると自動で解除される
            greetEvents.Subscribe(greet => Debug.Log(greet.Message)).AddTo(context.Lifetime);

            // 最初のイベントは、全部品の購読が終わったあとで送る
            context.Subscribed.Subscribe(() => greetEvents.OnNext(new GreetEvent("Hello, " + greeting.Name)));
        }
    }
}
```

::: warning `Subscribe` の中で `OnNext` を送らない
`Subscribe` メソッドは、スコープ内の部品が順番に呼ばれている途中です。ここで `OnNext` を送ると、**まだ購読を登録していない部品にはイベントが届きません**（部品の呼ばれる順序に結果が左右されます）。最初のイベントは、次のいずれかで送ってください。

- **`context.Subscribed.Subscribe(...)`（推奨）**: 全部品の購読の登録が終わった直後に呼ばれます。上のコードの形です。プールで再利用された貸出ごとに呼ばれます。
- **`OnEnable`**: 表示が有効になるときに呼ばれます。貸出のたびに呼ばれます。
- **`Start`**: 最初の表示のときに 1 回だけ呼ばれます。プールで再利用された 2 回目以降の貸出では呼ばれません。

※ `1.4.0` までに同梱されているサンプルの `HelloGreeter.cs` は、簡略化のため `Subscribe` の中で `OnNext` を送っています。1 つの部品だけなら動作しますが、この推奨の形に直してください。
:::

### ④ Spawner と `Factory` による生成（`Game/HelloSpawner.cs`）

生成する側の `MonoBehaviour` に `ILifetimeSpawner` を実装し、`[Mold("論理パス")]` を付けた `Factory<TDelegate>` を、`SpawnConfigure` で登録します（プールして再利用する場合は `PooledFactory<TDelegate>`）。

```csharp
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace DIecast.Samples.Basic
{
    public class HelloSpawner : MonoBehaviour, ILifetimeSpawner
    {
        // 論理パスは、Mold 配置フォルダ（既定: Assets/DIecastMolds）からの、拡張子なしの相対パス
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

### Prefab のルートに付く `MoldMetadata` について

`Hello.prefab` のルートには、Prefab のインポート時（または **Rebuild open scenes** の実行時）に `MoldMetadata` が自動で付きます。**Scope type** のプルダウンで `HelloLifetime` を選んで保存してください。

---

## 次のステップ

- **`Mold` と通常 Prefab の使い分けと、購読の寿命を理解する** → **[Core Concepts](/concepts)**
- **スコープ構築と `Factory` / `PooledFactory` の詳細仕様を見る** → **[Scopes & Ownership](/scopes)** / **[Prefabs, Molds & Preview](/prefabs-and-molds)**
