---
title: Public API & Migration（公開API一覧・計測マーカー・移行ガイド）
description: SPELs-DIecast 1.2+ の公開 API 一覧、Profiler マーカー（1.0.1+）、SemVer・1.0.0 以降の版ごとの変更と確認事項。
---

# Public API & Migration（公開API・計測・移行）

このページでは、利用者がコード上で直接扱う **公開 API 一覧（`1.2+`）**、**Profiler マーカー（`1.0.1+`）**、および **`1.0.0` 以降で、挙動の確認が必要な版の要点** をまとめます。変更履歴の全文は、本体リポジトリの [CHANGELOG.md](https://github.com/stonekiln/SPELs-DIecast/blob/main/Packages/com.stonekiln.spels-diecast/CHANGELOG.md) を参照してください。正式版（`1.0.0`）より前の版の情報は、[Legacy（1.0.0 より前）](/legacy) にまとめています。

---

## 1. 公開 API 一覧（`using DIecast.<機能群>;`）

### 1.1 `DIecast.Scopes`

| 公開型 | 宣言・継承 | 主な公開 / `protected` メンバー |
|---|---|---|
| `LifetimeObject` | `public abstract class : LifetimeScope` | `IReadOnlyList<GameObject> ChildObjects { get; }`（`1.3.0` で非推奨）<br>`protected virtual void Install(ContainerInstaller installer)`（`1.4.0+` で省略可）<br>`protected virtual void Register(ComponentRegister register)`（`1.4.0+` で省略可。省くと[自動登録](/scopes#auto-registration)） |
| `ContainerInstaller` | `public class` | `void Install<T>() where T : IInstaller, new()` |
| `ComponentRegister` | `public class` | `RegistrationBuilder ComponentInChild<T>() where T : MonoBehaviour` |
| `IInjectable` | `public interface` | `void Injection(InjectableResolver resolver)` |
| `InjectableResolver` | `public class` | `LifecycleCompletion Injected { get; }`<br>`void Inject<T>(out T value)`<br>`void Inject<T1, T2>(out T1, out T2)`（`1.2.0+`。4 つまで）<br>`T GetComponent<T>()`<br>`void Fail(Exception exception)` |
| `LifetimeOwnership`（`1.3.0` で非推奨） | `public sealed class : IDisposable` | `IReadOnlyList<GameObject> Objects { get; }`<br>`void Track(GameObject ownedObject)`<br>`void Dispose()` |
| `IOwnershipTracker`（`1.3.0+`） | `public interface` | `void Track(GameObject target, OwnedLifetime lifetime = OwnedLifetime.Scope, OwnedVisibility visibility = OwnedVisibility.Follow)`<br>`bool Untrack(GameObject target)` |
| `OwnedLifetime`（`1.3.0+`） | `public enum` | `Scope`, `Usage` |
| `OwnedVisibility`（`1.3.0+`） | `public enum` | `Follow`, `Restore`, `Manual` |

### 1.2 `DIecast.Prefabs`

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `MoldAttribute` | `[AttributeUsage(Field)] public sealed class : Attribute` | `MoldAttribute(string path)` / `string Path { get; }` |
| `MoldArgumentAttribute` | `[AttributeUsage(Class, AllowMultiple = true)] public sealed class : Attribute` | `MoldArgumentAttribute(Type type)` / `Type Type { get; }` |
| `ILifetimeSpawner` | `public interface` | `void SpawnConfigure(SpawnerBuilder builder)` |
| `SpawnerBuilder` | `public sealed class` | `SpawnerInjector Register()`（`Register(GameObject)` は移行用） |
| `Factory<TDelegate>` | `public sealed class : IMoldFactory where TDelegate : Delegate` | `TDelegate Spawn { get; }`（非プール生成） |
| `PooledFactory<TDelegate>` | `public sealed class : IMoldFactory where TDelegate : Delegate` | `TDelegate Spawn { get; }`（プール再利用生成）<br>`int ActiveCount { get; }` / `int IdleCount { get; }` / `void EndAll()` / `void Prewarm(int count)`（`1.4.0+`） |
| `MoldObjects` | `public static class` | `static GameObject Load(string path)` |

#### `builder.Register().Inject(...)` の呼び出し方

```csharp
// 非プール Factory<TDelegate>
builder.Register().Inject(out dialogFactory);
builder.Register().Inject(out secondDialogFactory, nameof(secondDialogFactory));

// プール再利用 PooledFactory<TDelegate>（maxRetained 既定 64、1 以上必須）
builder.Register().Inject(out bannerPool, maxRetained: 32);
builder.Register().Inject(out warnBannerPool, nameof(warnBannerPool), maxRetained: 8);
```

### 1.3 `DIecast.Events`（コア通信）

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `EventObject` | `public abstract record` | すべてのイベントの基底 `record` |
| `RequestEvent` / `ResponseEvent` | `public abstract record : EventObject` | `EventExchanger` の要求／応答の基底 `record` |
| `EventPort<T>` | `public class : Subject<T> where T : EventObject` | R3 `Subject<T>` の全メンバー（`OnNext`, `Subscribe` 等） |
| `EventExchanger<TReq, TRes>` | `[EventHub] public class` | `EventPort<TReq> Request { get; private set; }`<br>`EventPort<TRes> Response { get; private set; }`<br>`EventExchangerObservable<TReq, TRes> AsObservable()` |
| `EventExchangerObservable<TReq, TRes>` | `public class` | `IDisposable Subscribe(Func<TReq, TRes> func)` |
| `EventHubAttribute` | `[AttributeUsage(Class, Inherited = false)] public sealed class : Attribute` | `EventHubAttribute(Lifetime lifetime = Lifetime.Singleton)` |
| `BuilderExtensions` | `public static class` | `RegisterEvent<TEvent>(this IContainerBuilder, Lifetime = Singleton)`<br>`RegisterEventHub<THub>(this IContainerBuilder)` |
| `EventBusExtensions` | `public static class` | `Switch<TReq, TRes>(this Observable<TReq>, Subject<TRes>)` |

### 1.4 `DIecast.Events`（Input System 任意連携・実験的）

| アセンブリ | 公開型 | 主な公開メンバー |
|---|---|---|
| `DIecast.Runtime.InputSystem` | `InputPhase` | `enum { Started, Performed, Canceled }` |
| `DIecast.Runtime.InputSystem` | `IInputPressFilter` | `bool Blocks(InputAction action, InputAction.CallbackContext context)` |
| `DIecast.Runtime.InputSystem` | `InputActionBridge` | `static IDisposable Publish<TEvent>(leases, action, port, create)` |
| `DIecast.Runtime.InputSystem` | `InputMapLeases` | `Find(string)`, `IsActive(string)`, `Acquire(string)`, `AcquireExclusive(string)`, `AddFilter(IInputPressFilter)`, `Subscribe(...)`, `Priority` |
| `DIecast.Runtime.InputSystem` | `InputMapPriority` | `IReadOnlyList<string> Maps`, `InputActionAsset Reference`, `RankOf(string)`, `Create(params string[])` |
| `DIecast.Runtime.InputSystem` | `InputSystemHost` / `InputSystemInstaller` / `InputSystemLifetime` / `InputMapRequester` | `InputSystemHost.Leases`、基底スコープ型、Map 貸出部品 |
| `DIecast.Runtime.InputSystem.UI` | `InputUiGate` / `UiPressFilter` | uGUI 上のポインター押下貫通防止ゲート |

### 1.5 `DIecast.Lifetimes`

| 公開型 | 宣言・継承 | 主な公開メンバー |
|---|---|---|
| `UsageLifetime` | `public sealed class : IDisposable` | `CancellationToken Token { get; }` / `bool IsDisposed { get; }` / `Dispose()`（直接呼ぶのは `1.5.0` で非推奨） |
| `UsageLifetimeExtensions` | `public static class` | `static T AddTo<T>(this T resource, UsageLifetime lifetime) where T : IDisposable` |
| `IViewUpdatable` / `IViewBindable` | `public interface` | `UpdateView(ViewContext)` / `ViewBinding View { get; }`（同一部品で排他） |
| `ViewBinding` | `public abstract class` | `ViewBinding.Of<T1..T3>(source..., update, updated = null)` |
| `IUsageSubscriber` / `IReleasable` | `public interface` | `Subscribe(SubscriptionContext)` / `Release()` |
| `IViewUpdater` / `ISubscriberComponent` / `ISubscribingViewUpdater` | `public interface` | `IInjectable` との複合インターフェース |
| `ViewContext` / `SubscriptionContext` | `public sealed class` | `UpdatedView`・`Lifetime`・`Subscribed`・`Fail(Exception)` |
| `EndRequest` / `DestroyRequest` / `SpawnRequest` | `public record : RequestEvent` | 通常終了・強制破棄・子生成要求 |
| `LifecycleEventHub` | `[EventHub] public record` | `End`, `Destroy`, `Spawn` |
| `LifetimeStatistics`（`1.2.0+`） | `public static class` | `bool IsAvailable`、`LifetimeCounters Counters`、`Capture(List<ScopeSnapshot>, List<PoolSnapshot>)`、`string Describe()` / `string DescribeJson()`（`1.4.0+`）。Editor と Development Build だけで数える |
| `LifetimePool` / `LifetimePoolStorage<T>`（`1.4.0` で非推奨） | `public` | `2.0.0` で公開をやめます。数は `PooledFactory` の `ActiveCount`・`IdleCount`、Mold 以外のプールは `UnityEngine.Pool.ObjectPool<T>` を使います |

### 1.6 カスタムビルド用 Editor API（`DIecast.Editor`）

- `MoldAuthoring.RebuildOpenScenes()` / `MoldAuthoring.PrepareBuild(scenePaths)`（`1.5.0+`） — CI やカスタム `BuildPipeline.BuildPlayer` の直前に呼ぶ事前生成エントリ。同じ働きの `MoldBaker.RebuildOpenScenes` / `PrepareBuild` は `1.5.0` で非推奨です。
- `MoldBatch.Rebuild()` / `Validate()` / `Export()`（`1.2.0+`） — `-executeMethod` の入口。終了コードは 0（成功）・2（検査で誤り）・3（例外）。[画面なしの実行](/diagnostics#headless)
- `MoldSettings`（`1.2.0+` で生成先を追加） — `PrefabRoot`、`GeneratedRoot`、`DefaultGeneratedRoot`、`SavePrefabRoot(string)`、`SaveGeneratedRoot(string)`。`MoldBaker.GeneratedRoot` は定数からプロパティになった
- `MoldAuthoring`（`1.4.0+`） — `Create`・`Edit`・`Plan`・`SetReference`・`GenerateScripts`・`ApplyPendingScripts`。[コードから Mold を作る](/prefabs-and-molds#authoring)

### 1.7 テスト用（`DIecast.Testing`、`1.4.0+`）

- `MoldTestHost` / `SpawnedMold` / `EventRecorder<T>` — PlayMode のテストから Mold を生成して終わらせる道具。テストの asmdef の参照に `DIecast.Testing` を足し、`manifest.json` の `testables` にこのパッケージを書いて使います。[テストで生成する](/prefabs-and-molds#testing)
- `MoldTestHost.WithCatalog(catalog, register)`（`1.5.0+`） — Mold がさらに別の Mold を生成するときに使います。
- `ComponentTestHost`（`1.5.0+`） — Mold を作らずに、コードで組んだ部品を使い回して試します。
- `1.5.0+` は、asmdef を使わないプロジェクトの `Editor` フォルダのテストからも使えます。ゲーム本体のコードから使うと、コンパイルエラー [`SPELS0127`](/errors#spels0127) になります。

### 1.8 `2.0.0` で公開をやめるもの（`1.5.0` で非推奨） {#deprecated-150}

`1.5.0` で警告を 0 にすると、そのまま `2.0.0` へ上げられます。

| 非推奨の型・メンバー | 代わり |
|---|---|
| `LifetimeArguments`・`LifecycleRunner`・`LifecycleParticipants` | 生成は `Factory`・`PooledFactory`。テストは `ComponentTestHost` |
| `UsageLifetime.Dispose()` の直接の呼び出し | 使用の終了は `LifecycleEventHub.End`。自分で作った `UsageLifetime` は `using` で終える |
| `MoldBaker` | `MoldAuthoring.RebuildOpenScenes`・`PrepareBuild`、`MoldBatch`、`MoldSettings.PrefabRoot`・`GeneratedRoot` |
| `MoldBuildGuard` | なし（ビルドのたびに自動で動く） |
| `PrefabCatalog`・`MoldEntry`・`MoldDependency` | `MoldObjects.Load`、AI 向け出力の `index.json`。テストは `MoldTestHost.WithCatalog` |
| `MoldTestHost` の `catalog` を受け取るコンストラクター | `MoldTestHost.WithCatalog` |
| `FactoryBinding`・`MoldMetadata.Bindings`・`EventHubMetadata` | 内部のデータ。AI 向け出力の `index.json` |
| `MoldMetadata.EditorBake` | `MoldAuthoring` |
| `MoldSceneBootstrap` | なし（事前生成がシーンに足す） |
| `SpawnerBuilder`・`ComponentRegister`・`ContainerInstaller` のコンストラクター | `SpawnConfigure`・`Register`・`Install` が受け取るものを使う |

---

## 2. Profiler マーカー一覧（`1.0.1+`）

Editor と Development ビルドでのみ `ProfilerCategory.Scripts` として記録されます（Release ビルドではオーバーヘッドなし）。

| マーカー名 | 計測対象区間 |
|---|---|
| `SPELs-DIecast.Spawn` | Factory の `Spawn` 呼び出し全体（新規なら生成・構築・使用開始、再利用なら使用開始） |
| `SPELs-DIecast.CreateScope` | スコープの GameObject 作成から `Build` まで（`Spawn` の内側） |
| `SPELs-DIecast.Build` | VContainer のコンテナ構築（`CreateScope` とシーン開始の内側） |
| `SPELs-DIecast.BeginUse` | 使用開始（`Injection` から表示有効化まで） |
| `SPELs-DIecast.Injection` / `UpdateView` / `Subscribe` / `Show`（`1.2.0+`） | `BeginUse` の内側の各段階。対象の部品がない段階は記録しない |
| `SPELs-DIecast.End` | 使用終了の後始末と、プール返却または破棄 |
| `SPELs-DIecast.SceneStart` | シーン開始時の Root 構築と配置 Mold の起動 |

::: tip 計測時の注意
VContainer の `EnableDiagnostics` が有効だと登録・解決のたびにスタックトレースを取得します（Player ビルドでも有効になり得ます）。SPELs-DIecast の処理時間を計測するときは、**`EnableDiagnostics` の on / off 両方で確認してください**。

配布するビルドでは `EnableDiagnostics` を off にしてください。`1.1.4+` は、on のまま Development Build でない Player をビルドすると警告（[`SPELS0098`](/errors#spels0098)）を出します。設定は変えず、ビルドも止めません。
:::

---

## 3. バージョニング方針と版ごとの変更

`1.0.0` 以降は **SemVer** に従います（互換を壊す変更で major、機能追加で minor、修正・調整で patch）。

### 3.1 版ごとの確認・変更内容

| 版 | 確認・移行内容 | 保存形式 / 再生成 |
|---|---|---|
| **`1.5.0`** | **`2.0.0` で公開をやめる型とメンバーに、非推奨の予告を付けました**（[一覧](#deprecated-150)）。代わりに、`ComponentTestHost`、`MoldTestHost.WithCatalog`、`MoldAuthoring.RebuildOpenScenes`・`PrepareBuild` を追加しました。ゲーム本体が `DIecast.Testing` を使うと、コンパイルエラー [`SPELS0127`](/errors#spels0127) になります。 | `6`（再生成不要） |
| **`1.4.0`** | **再生成が必要です。** 対象のシーンを開いて **SPELs-DIecast > Rebuild open scenes** を実行し、シーンと変わった Prefab をコミットしてください。**挙動変更**: `Register` を上書きしていないスコープ型は、部品を[自動登録](/scopes#auto-registration)します。`Factory` で作った個体は、生成元の表示親が破棄されると片付きます。[ルートをスコープにする指定](/prefabs-and-molds#root-scope)、[コードから Mold を作る API](/prefabs-and-molds#authoring)、`PooledFactory` の `ActiveCount`・`IdleCount`・`EndAll`・`Prewarm`、[テストの補助](/prefabs-and-molds#testing)を追加しました。**`LifetimePool` と `LifetimePoolStorage<T>` は非推奨**です。 | **`6`（再生成が必要）** |
| **`1.3.0`** | Transform の親を移した対象を預ける `IOwnershipTracker` を追加しました（[使い方](/scopes#ownership)）。**`LifetimeOwnership` と `ChildObjects` は非推奨**です。`UsageLifetime.Token` と使用ごとの `LifecycleEventHub` を使われたときに初めて作るようにして、再利用 1 回の割当を減らしました。入力の Map の貸し借りで、有効な Map の集合が変わらないときは作り直しを省きます。順番と通知の契約は変わりません。 | `5`（再生成不要） |
| **`1.2.0`** | 検査（**Validate Molds**、画面なしの `MoldBatch`）、生成先の設定（`generatedRoot`）、実行時の統計、任意の AI 向け出力、同梱文書を追加しました。**`MoldBaker.GeneratedRoot` が定数からプロパティになりました**。属性の引数などの定数が要る場所で使っている場合は、`MoldSettings.DefaultGeneratedRoot` に替えてください。 | `5`（再生成不要） |
| **`1.1.4`** | 依存の **VContainer が `1.19.0`** になりました（`manifest.json` に `jp.hadashikick.vcontainer` を直接書いている場合は `1.19.0` に揃えてください）。`Factory` の呼び出しと使用開始の完了通知の内部を組み直し、呼び出しの段を減らしました（効くのは主に `EnableDiagnostics` が on のとき）。診断が on のまま Development Build でない Player をビルドすると警告（[`SPELS0098`](/errors#spels0098)）が出ます。Play Mode のテストのたびに空の Catalog が残る不具合を修正しました。公開 API は変わりません。 | `5`（再生成不要） |
| **`1.1.3`** | **`1.1.2` は、Input System（`com.unity.inputsystem`）が入っているプロジェクトでコンパイルできない**（`CS0122: 'SpelsMessage' is inaccessible`）ため、`1.1.3` に更新してください。`InternalsVisibleTo` の漏れの修正のみで、公開 API・挙動変更なし。Input System を使わないプロジェクトには影響なし。 | `5`（再生成不要） |
| **`1.1.2`** | 例外・Console のメッセージと Editor の案内を**英語化**し、`SPELS0007` 形式の ID と解説ページ（[Error Reference](/errors)）の URL を付与。メッセージを `Contains` で調べるテスト・ログ監視は、ID で調べる形に直す。公開 API・挙動変更なし。 | `5`（再生成不要） |
| **`1.1.1`** | セキュリティ・堅牢性修正（Input 生成物のエスケープ・手書きファイル保護、`IReadOnlyList` 読み取り専用ラッパー化等）。挙動・API 変更なし。 | `5`（再生成不要） |
| **`1.1.0`** | **挙動変更**: 新規生成 Mold を非 active で生成し、初回 `Awake` / `OnEnable` が第7フェーズ（注入・UpdateView・購読後の表示時）に 1 回だけ走るよう変更。`Awake` が注入前に走る前提のコードは見直しが必要。 | `5`（再生成不要） |
| **`1.0.1`〜`1.0.4`** | Profiler マーカー追加（`1.0.1`）、使用開始・終了時の一時メモリ割当削減（`1.0.2`〜`1.0.3`）、Editor 事前生成・診断待ち時間短縮（`1.0.4`）。挙動・API 変更なし。 | `5`（再生成不要） |
| **`1.0.0`** | 正式版リリース・OpenUPM 標準導入対応（`0.6.1` から実装・保存形式を維持）。 | `5`（再生成不要） |
