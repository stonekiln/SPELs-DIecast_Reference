---
title: Public API & Migration（公開API一覧・変更履歴・移行ガイド）
description: 深さ2公開名前空間の全公開型・主要シグネチャ一覧、0.1.0〜0.6.1+ の変更履歴および破壊的変更の移行対応表。
---

# Public API & Migration（公開API一覧・変更履歴・移行ガイド）

このページでは、利用者がコード上で直接扱う **深さ2公開名前空間（`DIecast.<機能群>`）の全公開型・主要シグネチャ一覧**、内部下位名前空間（深さ3〜4）の対応表、および **`0.1.0`〜`1.0.0` の変更履歴と破壊的変更の移行表** をまとめます。

---

## 1. 深さ2公開 API リファレンス一覧

### 1.1 `DIecast.Scopes`（アセンブリ: `DIecast.Runtime`）

| 公開型 | 宣言・継承 | 主な公開 / `protected` メンバー |
|---|---|---|
| `LifetimeObject` | `public abstract class : LifetimeScope` | `IReadOnlyList<GameObject> ChildObjects { get; }`<br>`protected abstract void Install(ContainerInstaller installer)`<br>`protected abstract void Register(ComponentRegister register)` |
| `ContainerInstaller` | `public class` | `void Install<T>() where T : IInstaller, new()` |
| `ComponentRegister` | `public class` | `RegistrationBuilder ComponentInChild<T>() where T : MonoBehaviour` |
| `IInjectable` | `public interface` | `void Injection(InjectableResolver resolver)` |
| `InjectableResolver` | `public class` | `LifecycleCompletion Injected { get; }`<br>`void Inject<T>(out T value)`<br>`T GetComponent<T>()`<br>`void Fail(Exception exception)` |
| `LifetimeOwnership` | `public sealed class : IDisposable` | `IReadOnlyList<GameObject> Objects { get; }`<br>`void Track(GameObject ownedObject)`<br>`void Dispose()` |

### 1.2 `DIecast.Prefabs`（アセンブリ: `DIecast.Runtime`）

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `MoldAttribute` | `[AttributeUsage(Field)]`<br>`public sealed class : Attribute` | `MoldAttribute(string path)`<br>`string Path { get; }` |
| `MoldArgumentAttribute` | `[AttributeUsage(Class, AllowMultiple = true)]`<br>`public sealed class : Attribute` | `MoldArgumentAttribute(Type type)`<br>`Type Type { get; }` |
| `ILifetimeSpawner` | `public interface` | `void SpawnConfigure(SpawnerBuilder builder)` |
| `SpawnerBuilder` | `public sealed class` | `SpawnerInjector Register()`<br>`SpawnerInjector Register(GameObject prefab)`（移行用） |
| `Factory<TDelegate>` | `public sealed class : IMoldFactory`<br>`where TDelegate : Delegate` | `TDelegate Spawn { get; }`（非プール生成） |
| `PooledFactory<TDelegate>` | `public sealed class : IMoldFactory`<br>`where TDelegate : Delegate` | `TDelegate Spawn { get; }`（プール再利用生成） |
| `IMoldFactory` | `public interface` | マーカーインターフェース（メンバーなし） |
| `MoldObjects` | `public static class` | `static GameObject Load(string path)` |

#### `SpawnerInjector`（`DIecast.Prefabs.Spawning` — `builder.Register()` の戻り値）の `Inject` シグネチャ

```csharp
// 非プール Factory<TDelegate> (TDelegate = Action / Action<T1..T3> / Func<TResult> / Func<T1..T3, TResult>)
builder.Register().Inject(out Factory<TDelegate> factory, string fieldName = null);

// プール再利用 PooledFactory<TDelegate> (DefaultMaxRetained = 64, maxRetained >= 1)
builder.Register().Inject(out PooledFactory<TDelegate> factory, string fieldName = null, int maxRetained = 64);

// 素のデリゲート受け取り（非プール、fieldName 指定なし）
builder.Register().Inject(out Action<...> spawnDelegate);
builder.Register().Inject(out Func<..., TResult> spawnDelegate);
```

### 1.3 `DIecast.Events` — コア通信（アセンブリ: `DIecast.Runtime`）

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `EventObject` | `public abstract record` | すべてのイベントメッセージの基底 `record` |
| `RequestEvent` | `public abstract record : EventObject` | 要求イベントの基底 `record` |
| `ResponseEvent` | `public abstract record : EventObject` | 応答イベントの基底 `record` |
| `EventPort<T>` | `public class : Subject<T>`<br>`where T : EventObject` | R3 `Subject<T>` の全メンバー（`OnNext(T)`, `Subscribe(...)` 等） |
| `EventExchanger<TReq, TRes>` | `[EventHub] public class`<br>`where TReq : RequestEvent`<br>`where TRes : ResponseEvent` | `EventPort<TReq> Request { get; }`<br>`EventPort<TRes> Response { get; }`<br>`EventExchangerObservable<TReq, TRes> AsObservable()` |
| `EventExchangerObservable<TReq, TRes>` | `public class` | `IDisposable Subscribe(Func<TReq, TRes> func)` |
| `EventHubAttribute` | `[AttributeUsage(Class, Inherited = false)]`<br>`public sealed class : Attribute` | `EventHubAttribute(Lifetime lifetime = Lifetime.Singleton)`<br>`Lifetime Lifetime { get; }` |
| `BuilderExtensions` | `public static class` | `static RegistrationBuilder RegisterEvent<TEvent>(this IContainerBuilder builder, Lifetime lifetime = Lifetime.Singleton) where TEvent : EventObject`<br>`static RegistrationBuilder RegisterEventHub<THub>(this IContainerBuilder builder)` |
| `EventBusExtensions` | `public static class` | `static EventExchangerObservable<TReq, TRes> Switch<TReq, TRes>(this Observable<TReq> current, Subject<TRes> next)` |

### 1.4 `DIecast.Events` — Input System 任意連携（`DIECAST_INPUT_SYSTEM` / `DIECAST_UGUI`）

| アセンブリ | 公開型 | 宣言・主な公開メンバー |
|---|---|---|
| `DIecast.Runtime.InputSystem` | `InputPhase` | `public enum { Started, Performed, Canceled }` |
| `DIecast.Runtime.InputSystem` | `IInputPressFilter` | `bool Blocks(InputAction action, InputAction.CallbackContext context)` |
| `DIecast.Runtime.InputSystem` | `InputActionBridge` | `static IDisposable Publish<TEvent>(InputMapLeases leases, InputAction action, EventPort<TEvent> port, Func<InputPhase, InputAction.CallbackContext, TEvent> create) where TEvent : EventObject` |
| `DIecast.Runtime.InputSystem` | `InputMapLeases` | `InputMapLeases(InputActionAsset source, InputMapPriority priority = null)`<br>`InputMapPriority Priority { get; set; }`<br>`InputAction Find(string mapAndAction)` / `bool IsActive(string mapName)`<br>`IDisposable Acquire(string mapName)` / `IDisposable AcquireExclusive(string mapName)`<br>`IDisposable AddFilter(IInputPressFilter filter)`<br>`IDisposable Subscribe(InputAction action, Action<InputPhase, InputAction.CallbackContext> handler)` |
| `DIecast.Runtime.InputSystem` | `InputMapPriority` | `ScriptableObject`: `IReadOnlyList<string> Maps { get; }`, `InputActionAsset Reference { get; }`, `int RankOf(string mapName)`, `static InputMapPriority Create(params string[] topToBottom)` |
| `DIecast.Runtime.InputSystem` | `InputLeaseTable` | `event Action Changed`, `int ExclusiveCount { get; }`, `IDisposable Acquire(string mapName, bool exclusive = false)`, `bool IsActive(string mapName)`, `IEnumerable<string> ActiveMaps()`, `int SharedCountOf(string mapName)` |
| `DIecast.Runtime.InputSystem` | `InputSystemHost` | `MonoBehaviour`: `InputMapLeases Leases { get; }` |
| `DIecast.Runtime.InputSystem` | `InputSystemInstaller` | `IInstaller`: `void Install(IContainerBuilder builder)` |
| `DIecast.Runtime.InputSystem` | `InputSystemLifetime` | `LifetimeObject`: `Install` / `Register` で `InputSystemInstaller` と `InputSystemHost` を登録 |
| `DIecast.Runtime.InputSystem` | `InputMapRequester` | `MonoBehaviour, ISubscriberComponent`: 指定 Map をスコープの使用期間中貸出 |
| `DIecast.Runtime.InputSystem.UI` | `UiPressFilter` | `UiPressFilter(bool onlyInteractive = true)`, `bool Blocks(...)` |
| `DIecast.Runtime.InputSystem.UI` | `InputUiGate` | `MonoBehaviour, ISubscriberComponent`: スコープ使用期間中に `UiPressFilter` を有効化 |

### 1.5 `DIecast.Lifetimes`（アセンブリ: `DIecast.Runtime`）

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `UsageLifetime` | `public sealed class : IDisposable` | `CancellationToken Token { get; }`<br>`bool IsDisposed { get; }`<br>`void Dispose()` |
| `UsageLifetimeExtensions` | `public static class` | `static T AddTo<T>(this T resource, UsageLifetime lifetime) where T : IDisposable` |
| `IViewUpdatable` | `public interface` | `void UpdateView(ViewContext context)` |
| `IViewBindable` | `public interface` | `ViewBinding View { get; }` |
| `ViewBinding` | `public abstract class` | `static ViewBinding Of<T1>(Func<T1> source, Action<T1> update, Action updated = null)`<br>`static ViewBinding Of<T1, T2>(Func<T1> source1, Func<T2> source2, Action<T1, T2> update, Action updated = null)`<br>`static ViewBinding Of<T1, T2, T3>(Func<T1> source1, Func<T2> source2, Func<T3> source3, Action<T1, T2, T3> update, Action updated = null)` |
| `IUsageSubscriber` | `public interface` | `void Subscribe(SubscriptionContext context)` |
| `IReleasable` | `public interface` | `void Release()` |
| `IViewUpdater` | `public interface` | `: IInjectable, IViewUpdatable` |
| `ISubscriberComponent` | `public interface` | `: IInjectable, IUsageSubscriber` |
| `ISubscribingViewUpdater` | `public interface` | `: IViewUpdater, ISubscriberComponent` |
| `ViewContext` | `public sealed class` | `LifecycleCompletion UpdatedView { get; }`<br>`void Fail(Exception exception)` |
| `SubscriptionContext` | `public sealed class` | `UsageLifetime Lifetime { get; }`<br>`LifecycleCompletion Subscribed { get; }`<br>`void Fail(Exception exception)` |
| `EndRequest` | `public record : RequestEvent` | `new EndRequest()`（通常終了：プール返却または破棄） |
| `DestroyRequest` | `public record : RequestEvent` | `new DestroyRequest()`（強制破棄：プール対象でも破棄） |
| `SpawnRequest` | `public record : RequestEvent` | `new SpawnRequest(Action Factory)` |
| `LifecycleEventHub` | `[EventHub] public record` | `EventPort<EndRequest> End`<br>`EventPort<DestroyRequest> Destroy`<br>`EventPort<SpawnRequest> Spawn` |

### 1.6 Editor 公開型および深さ3〜4下位名前空間（参考）

利用者が通常のアプリケーションロジックで直接記述する必要はありませんが、カスタムビルドパイプラインや内部構造の理解に役立つ公開型・下位名前空間の一覧です。

| 名前空間（深さ） | 主な配置型 | 用途 |
|---|---|---|
| `DIecast.Editor`（Editor） | `MoldBaker`, `MoldSettings`, `MoldBuildGuard` | `MoldBaker.RebuildOpenScenes()`, `MoldBaker.PrepareBuild(scenePaths)`, `MoldSettings.PrefabRoot` |
| `DIecast.Editor.Processing`（Editor） | `LifetimeSceneProcessor`, `EventHubLinkerProcessor` | ビルド時のシーン処理・IL2CPP `link.xml` 生成パイプライン |
| `DIecast.Editor.Inspectors`（Editor） | `MoldCatalogWindow` | カタログ一覧 EditorWindow |
| `DIecast.Editor.InputSystem`（Editor） | `InputEventGenerator`, `InputEventGeneratorMenu`, `InputBindingOverlap`, `InputMapPriorityEditor` | `.inputactions` コード生成と重複バインド解析 |
| `DIecast.Scopes.Roots`（深さ3） | `RootLifetimeScope` | シーンルート用 `LifetimeObject` 実装 |
| `DIecast.Prefabs.Spawning`（深さ3） | `SpawnerInjector` | `SpawnerBuilder.Register()` の戻り値（`Inject` メソッド群） |
| `DIecast.Prefabs.Molds`（深さ3） | `MoldMetadata`, `MoldSceneBootstrap`, `FactoryBinding` | Prefab / シーンにシリアライズされる事前生成メタデータ |
| `DIecast.Prefabs.Catalogs`（`.Entries` 深さ3〜4） | `PrefabCatalog`, `MoldPath`, `MoldEntry`, `MoldDependency` | `Assets/SPELs-DIecast/Generated/Catalog_<SceneGUID>.asset` のデータ構造 |
| `DIecast.Events.Registration`（深さ3） | `EventHubMetadata` | `[EventHub]` の構造解析メタデータ |
| `DIecast.Lifetimes.Lifecycle`（`.Phases` 深さ3〜4） | `LifecycleRunner`, `LifecycleState`, `LifecycleParticipants`, `LifecycleCompletion` | 7段階同期ライフサイクル実行器と完了通知トークン |
| `DIecast.Lifetimes.Pooling`（`.Storage` 深さ3〜4） | `LifetimePool`, `LifetimeArguments`, `LifetimePoolStorage<T>` | 固定 DI コンテナ再利用プールと引数差し替えストレージ |

---

## 2. 破壊的変更の移行ガイド

### 2.1 `0.4.x` 以前 → `0.5.0+` への API 書き換え対応表

`0.5.0` で Factory 型・プール登録メソッド・使用終了要求の名前が統一されました。旧 API は廃止されているため、以下の対応表に従って書き換えたあと **SPELs-DIecast > Rebuild open scenes** を実行してください。

| 項目 | 旧 API（`0.4.x` 以前 — 廃止） | 現行 API（`0.5.0` 〜 `0.6.1+`） |
|---|---|---|
| **戻り値なし Factory（0〜3引数）** | `ActionFactory`<br>`ActionFactory<T1>` / `<T1, T2>` / `<T1, T2, T3>` | `Factory<Action>`<br>`Factory<Action<T1>>` / `Factory<Action<T1, T2>>` / `Factory<Action<T1, T2, T3>>` |
| **戻り値あり Factory（0〜3引数）** | `Factory<TResult>`<br>`Factory<T1, TResult>` / `<T1, T2, TResult>` / `<T1, T2, T3, TResult>` | `Factory<Func<TResult>>`<br>`Factory<Func<T1, TResult>>` / `Factory<Func<T1, T2, TResult>>` / `Factory<Func<T1, T2, T3, TResult>>` |
| **プール再利用 Factory と `Inject`** | `Factory<...>` + `builder.RegisterPooled(n).Inject(out factory)`<br>または `builder.RegisterPooled().Inject(out factory)` | **`PooledFactory<TDelegate>`** + **`builder.Register().Inject(out factory, maxRetained: n)`**（既定 `64`） |
| **スコープ型指定（`0.3.0` で移行済）** | `builder.Register<TScope>()` / `builder.RegisterPooled<TScope>(n)` | スコープ型は Prefab ルートの `MoldMetadata` で選択し、コード側は **`builder.Register()`** のみ記述 |
| **使用終了要求イベントとポート** | `ReleaseRequest` / `hub.Release` | **`EndRequest`** / **`hub.End`**（`IReleasable.Release()` は後始末コールバックのまま継続） |

### 2.2 その他の版を跨ぐ移行ポイントと保存形式番号

| 跨ぐバージョン | 必要な移行対応 | `MoldMetadata` 保存形式 |
|---|---|---|
| **`0.6.1` → `1.0.0`** | 対応不要（コードは `0.6.1` から変更なし）。`OpenUPM` から導入する場合は、`manifest.json` の依存を Git URL から `"com.stonekiln.spels-diecast": "1.0.0"` に変え、`scopedRegistries` の `scopes` に `com.stonekiln` を足す。 | `5`（再生成不要） |
| **`0.5.x` → `0.6.0` / `0.6.1`** | `Mold` Prefab 内に別の `Mold` を Prefab 入れ子にしている箇所があれば、サブ Prefab を `PrefabRoot` 外へ移動するか独立した `Mold` として分離する。また非シリアライズ引数を持つ `Mold` がシーンに誤配置されていれば `PlacedMoldChecker`（`0.6.1`）のエラーに従い `Factory` 生成へ切り替える。 | `5` |
| **`0.4.x` → `0.5.0`** | 上表の Factory / `EndRequest` 書き換え後、`FactoryType` 文字列更新のため **SPELs-DIecast > Rebuild open scenes** で再ベイクして保存する。 | `5`（要再ベイク） |
| **`0.3.0` → `0.3.1`** | `ProjectSettings/SPELs-DIecast.json` 未設定時の既定フォルダが `Assets/SPELs-DIecast/Prefabs` から **`Assets/DIecastMolds`** へ変更。既存フォルダを `.meta` ごと `Assets/DIecastMolds` へ移動するか、Project Settings で旧パスを明示指定する。 | `5` |
| **`0.2.x` → `0.3.0`** | スコープ型に `[MoldArgument(typeof(T))]` を付与し、各 `Mold` Prefab の `MoldMetadata` でスコープ型を選択したうえで **Rebuild open scenes** を実行する。 | `4` → `5`（要再生成） |
| **`0.1.0` → `0.2.0` / `0.2.1`** | 保存形式更新のため **Rebuild open scenes** を実行してシーンを保存する。 | `2` → `4`（要再生成） |

---

## 3. バージョン別変更履歴（`0.1.0` 〜 `1.0.0`）

### `1.0.0`
- **正式版**: コードは `0.6.1` から変更なし（保存形式 `5` のまま、再生成不要）。`OpenUPM`（`com.stonekiln.spels-diecast`）から導入でき、Package Manager の My Registries で版の一覧と更新を扱える。ドキュメントの主をこのリファレンスサイトにし、`package.json` の `documentationUrl` から開ける。`1.0.0` 以降は、互換を壊す変更で major、機能の追加で minor、修正で patch を上げる。

### `0.6.1`
- **シーン配置 `Mold` の非シリアライズ引数即時検査（`PlacedMoldChecker`）を追加**: Unity がシリアライズできない型の `[MoldArgument]` を持つ `Mold` をシーンへ置いた時点で Console にエラーを出力（クリックで該当オブジェクトを選択、同一エラーの重複連投を抑制）。`MoldMetadata` Inspector にも配置インスタンス側はエラー、Prefab アセット側は「Factory 専用」の案内を表示。

### `0.6.0`
- **破壊的変更 — Prefab 内での `Mold` 入れ子禁止**: `PrefabRoot` 配下の `Mold` の中に別の `Mold` が（直接または通常 Prefab 経由で）入れ子になっている場合、子スコープが作られず平坦化される誤動作を防ぐため `MoldBaker` が `BuildFailedException` で停止するよう変更。

### `0.5.0`
- **破壊的変更 — `Factory<TDelegate>` / `PooledFactory<TDelegate>` への統一**: デリゲート（`Action` / `Func` 0〜3引数）を包む2型に整理し、`RegisterPooled` を廃止して `Register().Inject(out pooledFactory, maxRetained: 64)` に一本化。
- **破壊的変更 — `EndRequest`（`hub.End`）への改名**: `IReleasable.Release` との混同を避けるため終了要求を `EndRequest` / `LifecycleEventHub.End` に改名（`DestroyRequest` は強制破棄として継続）。
- **親子プーリング契約の明文化**: プール対象の親が返却される際、子が先に終了し `PooledFactory` の子は子のプールへ返却・`Factory` の子は破棄され、再貸出時の子再開は親が手動で `Spawn` を呼び直す契約を確立（要再ベイク）。

### `0.4.0`
- **新 Input System 連携（`DIECAST_INPUT_SYSTEM` / `DIECAST_UGUI`、実験的）を追加**: `InputMapLeases` による参照カウント共有貸出・排他貸出・`InputMapPriority` 優先順位・初期押しっぱなし除去・`InputActionBridge`・UI クリック貫通防止 `InputUiGate`・`.inputactions` からのコード生成（**Assets > SPELs-DIecast > Generate Input Events**）と `InputSystem` サンプルを追加。
- **Player ビルド時の配置 `Mold` 起動修正**: ビルド処理中のシーンで Prefab インスタンス情報が剥がれる問題に対し、保存済みシーンとの階層照合で配置 `Mold` を特定するよう修正。`EditorOnly` オブジェクトをビルド用カタログから除外。

### `0.3.2`
- 引数スロットへの値入力をシーン配置 `Mold` インスタンスの Inspector のみに限定し、Prefab アセット側は引数型一覧の表示のみに整理（Prefab 側の古い入力済みフラグが配置先へ引き継がれないよう改善）。

### `0.3.1`
- **破壊的変更 — `Mold` 配置フォルダの既定値を `Assets/DIecastMolds` に変更**（生成物フォルダ `Assets/SPELs-DIecast/Generated` は不変）。Project Settings からの確認ダイアログ付きフォルダ作成に対応。配置 `Mold` 内の通常入れ子 Prefab 誤判定を修正。

### `0.3.0`
- **破壊的変更 — シーン直接配置 `Mold` 対応と `MoldMetadata` へのスコープ型保持（保存形式 `5`）**: `SpawnerBuilder.Register<TScope>()` を廃止し、Prefab ルートの `MoldMetadata` でスコープ型を選択する方式へ移行。`[MoldArgument(typeof(T))]` による型照合、シーン配置 `Mold` の複数同時プレビュー（**SPELs-DIecast > Preview**）、スコープ型の `link.xml` 保護を追加。

### `0.2.1`
- Prefab モードの表示プレビューを `Mold` ルート単位に集約し、元の Prefab 編集時・保存（Auto Save 含む）後の自動再描画と部品別折りたたみ UI を改善。

### `0.2.0`
- `IViewBindable` と `ViewBinding.Of`（1〜3入力）および Prefab モードの Scene ビュー表示プレビュー、`MoldMetadata` のツリー形式 Inspector を追加（保存形式 `4`）。

### `0.1.0`
- `SPELs-DIecast`（`com.stonekiln.spels-diecast`）として独立 UPM パッケージ化（MIT License）。`DIecast.Runtime` / `DIecast.Editor` 分離、`ProjectSettings/SPELs-DIecast.json` 設定、固定生成先 `Assets/SPELs-DIecast/Generated`、`IsExternalInit` 同梱、`Basic` サンプルを追加。
