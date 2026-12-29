# AI エージェント向け実装ガードレール（SPELs-DIecast 1.5+）

このセクションは、SPELs-DIecast を使って Unity コードを生成・保守する AI エージェントが**取り違えやすい制約・禁止パターン**をまとめた補足です（人間向け HTML ページには出力されず、`llms-full.txt` にのみ結合されます）。

## 1. 廃止済み旧 API を生成しない

`0.5.0` 以降（現行 `1.5+`）で廃止された以下の API は使用禁止です。

| 廃止済み（生成禁止） | 現行 API（`1.5+`） |
|---|---|
| `builder.Register<TScope>()` | `builder.Register().Inject(out factory)` |
| `builder.RegisterPooled<TScope>(...)` | `builder.Register().Inject(out pooledFactory, maxRetained: 64)` |
| `ActionFactory<...>` | `Factory<Action<...>>` / `Factory<Func<..., TResult>>` |
| `ReleaseRequest` / `hub.Release` | `EndRequest` / `hub.End` |
| `LifetimeOwnership` / `ownership.Track` / `ChildObjects`（`1.3.0` で非推奨） | `IOwnershipTracker` を `Inject` して `Track` / `Untrack`（`1.3.0+`） |
| `LifetimePool` / `LifetimePoolStorage<T>`（`1.4.0` で非推奨） | `PooledFactory` の `ActiveCount`・`IdleCount`・`EndAll`・`Prewarm`。Mold 以外のプールは `UnityEngine.Pool.ObjectPool<T>` |
| `LifecycleRunner` / `LifetimeArguments`（`1.5.0` で非推奨） | 生成は `Factory`・`PooledFactory`。テストは `DIecast.Testing.ComponentTestHost` |
| `MoldBaker`（`1.5.0` で非推奨） | `MoldAuthoring.RebuildOpenScenes` / `PrepareBuild`、`MoldBatch` |
| `UsageLifetime.Dispose()` の直接の呼び出し（`1.5.0` で非推奨） | 使用の終了は `LifecycleEventHub.End`。自分で作った `UsageLifetime` は `using` で終える |

- プール有無はフィールドの型（`Factory<TDelegate>` vs `PooledFactory<TDelegate>`）で決まります。`maxRetained` は `PooledFactory` の `Inject` 呼び出しにのみ指定します（1 以上、既定 64）。

## 2. ライフサイクルと `Awake` / `Destroy` の禁止パターン

- **`Destroy(gameObject)` を直接呼ばない**: スコープ内の部品が自身を終了するときは必ず `hub.End.OnNext(new EndRequest())`（または強制破棄時は `hub.Destroy.OnNext(new DestroyRequest())`）を発行します。直接 `Destroy` するとプール返却・子スコープ終了・`UsageLifetime` 破棄がバイパスされます。
- **`Awake` の時期（`1.1.0+`）**: 新規生成 Mold は非 active で生成され、**`Injection → Injected → UpdateView → UpdatedView → Subscribe → Subscribed` のあと、最後の表示有効化で初回 `Awake` が走ります**。注入より前に `Awake` が走ることを前提にした初期化は書かないでください。また、プール再利用（2回目以降）では `Awake` は再実行されません。
- **可変引数は毎回 `Injection(InjectableResolver)` で受け取る**: 固定 DI コンテナ内の `Singleton` コンストラクタで初回生成時の引数をキャッシュすると、プール再貸出時に古い値が残ります。
- **購読は必ず `.AddTo(context.Lifetime)`**: `destroyCancellationToken` 等の `GameObject` 破棄寿命に紐づけるとプール返却時に解除されず二重購読になります。
- **非同期・遅延処理と旧期間 Hub**: 遅延処理（タイマーや非同期コールバック）がプール再利用後に発火すると危険です。必ず `context.Lifetime.CancellationToken` で停止するか、使用開始時の `LifecycleEventHub` をローカル変数へ保持して呼んでください（可変フィールドから次回貸出の Hub を読まないこと）。

## 3. 名前空間と `using` の原則

- 利用者コードで必要な公開型はすべて深さ2の4名前空間に配置されています：
  - `DIecast.Scopes`
  - `DIecast.Prefabs`
  - `DIecast.Events`（**Input System / uGUI 連携の全公開型も `DIecast.Events` 所属**）
  - `DIecast.Lifetimes`
- `DIecast.Runtime.*` や深さ3〜4の下位名前空間、および `LifetimeObject` の `internal` メソッド（`Prepare` / `BuildPrepared` / `BeginUse` 等）を直接参照しないでください。
- 自前コードの名前空間に `InputSystem` という末尾名を使うと Unity の `InputSystem` クラスと衝突してコンパイルエラーになるため避けてください（例: `MyGame.InputSample` のようにする）。

## 4. Unity 設定・互換性の注意点

- **`VContainerSettings`**: SPELs の `RootLifetimeScope` を `VContainerSettings` の Root Lifetime Scope 欄へ指定しないでください（既存 VContainer 用の独自 Root がある場合はそれを削除する必要はありません）。
- **`IsExternalInit`**: SPELs-DIecast は `System.Runtime.CompilerServices.IsExternalInit` を同梱します。プロジェクト内や他パッケージに同名の `public` 定義があると競合するため、重複定義があれば削除してください。
- **Prefab 内 Mold 入れ子禁止**: 1つの Mold Prefab 内に別の `MoldMetadata` を入れ子で配置すると静的検査でエラーになります。動的子要素は `Factory` / `PooledFactory` で生成するか、シーン直接配置で親子階層を組んでください。
- **MonoBehaviour 1クラス1ファイル**: Prefab やシーンにアタッチする `LifetimeObject` 派生型や部品 `MonoBehaviour` は必ずクラス名と同名の `.cs` ファイルに分けてください。
