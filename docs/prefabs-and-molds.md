---
title: Prefabs, Molds & Preview（Mold・Factory・表示プレビュー）
description: Factory / PooledFactory / シーン直接配置の選び方、[MoldArgument] の契約、ViewBinding による Editor 表示プレビュー、MoldObjects.Load。
---

# Prefabs, Molds & Preview（Mold・Factory・表示プレビュー）

`DIecast.Prefabs` では、Prefab を型付き引数付きの鋳型（`Mold`）として扱い、**毎回生成（`Factory`）・プール再利用（`PooledFactory`）・シーン直接配置** の 3 パターンと Editor 表示プレビューを提供します。

---

## どの作り方を選ぶか（3パターンの選択表）

| やりたいこと | 使う手段 | 引数の渡し方 | 終了（`EndRequest`）時の挙動 |
|---|---|---|---|
| **必要なときだけ作り、終わったら破棄する**（確認ダイアログ等） | `Factory<TDelegate>` | `factory.Spawn(arg1, ...)`（非シリアライズ型も可） | `GameObject` ごと `Destroy` |
| **何度も出し入れして再利用する**（通知バナー・アイテム・敵等） | `PooledFactory<TDelegate>` | `pool.Spawn(arg1, ...)`（非シリアライズ型も可） | 非表示にしてプールへ返却（2回目以降は `Instantiate`/`Build` なし） |
| **シーンに最初から定位置で置く**（HUD 基盤・ステージ管理等） | シーン直接配置 `Mold` | シーン上の `MoldMetadata` Inspector で入力（シリアライズ型のみ） | `Destroy`（プールされない） |

※生成された個体内の部品は、自分がどの手段で作られたかを知る必要はありません。終了するときは常に `hub.End.OnNext(new EndRequest())` を送るだけです。

---

## 1. 動く1セットで見る：Mold 定義 → Factory 生成 → ViewBinding プレビュー

同じ `BannerContent` 引数型を使って、**Mold のスコープ型・View 部品・Spawner・`Func` 戻り値付きダイアログ** まで 1 続きで動作する構成です。

### ① 引数型・スコープ型・View 部品（`Notices/Banner.prefab`）

1. `Assets/DIecastMolds/Notices/Banner.prefab` を作成します。
2. ルートの `MoldMetadata` のスコープ型で `NoticeBannerLifetime` を選びます。
3. 子に `NoticeBannerView` と任意の UI 部品を付けます（MonoBehaviour は 1 クラス 1 ファイルに分けます）。

```csharp
// NoticeTypes.cs
using System;
using UnityEngine;

namespace MyApp.Notices
{
    [Serializable]
    public struct BannerContent
    {
        public string Title;
        public Color AccentColor;
    }

    // Func 戻り値で呼び出し元へ返すハンドル例（別 Mold の子スコープに登録して返す）
    public sealed class NoticeDialogHandle
    {
        public string DialogId { get; }
        public NoticeDialogHandle(string dialogId) => DialogId = dialogId;
    }
}
```

```csharp
// NoticeBannerLifetime.cs
using DIecast.Prefabs;
using DIecast.Scopes;

namespace MyApp.Notices
{
    [MoldArgument(typeof(BannerContent))]
    public sealed class NoticeBannerLifetime : LifetimeObject
    {
        protected override void Install(ContainerInstaller installer)
        {
        }

        protected override void Register(ComponentRegister register)
        {
            register.ComponentInChild<NoticeBannerView>();
        }
    }
}
```

```csharp
// NoticeBannerView.cs
using DIecast.Lifetimes;
using DIecast.Scopes;
using UnityEngine;

namespace MyApp.Notices
{
    public sealed class NoticeBannerView : MonoBehaviour, IInjectable, IViewBindable
    {
        BannerContent content;

        public void Injection(InjectableResolver resolver)
        {
            resolver.Inject(out content);
        }

        // 実行時の表示更新と Editor プレビューを1つの定義で兼用する
        public ViewBinding View => ViewBinding.Of(
            source: () => content,
            update: value =>
            {
                // TMP_Text や任意の UI へ反映する
                Debug.Log($"[Banner] {value.Title} ({value.AccentColor})");
            });
    }
}
```

### ② `ILifetimeSpawner` と `Factory` / `PooledFactory`

プールの有無はフィールドの型（`Factory` か `PooledFactory` か）で決まります。`Notices/ModalDialog.prefab` 側は `[MoldArgument(typeof(BannerContent))]` を持ち、子スコープの `Install` で `builder.RegisterInstance(new NoticeDialogHandle("modal"))` のように `NoticeDialogHandle` を登録しておきます。

```csharp
// NoticeDirector.cs（シーンまたは親 Mold の部品として配置）
using System;
using DIecast.Prefabs;
using UnityEngine;

namespace MyApp.Notices
{
    public sealed class NoticeDirector : MonoBehaviour, ILifetimeSpawner
    {
        // 非プール: Spawn のたびに新規生成し、子スコープから解決した NoticeDialogHandle を返す
        [Mold("Notices/ModalDialog")]
        Factory<Func<BannerContent, NoticeDialogHandle>> dialogFactory;

        // プール再利用: maxRetained は待機個体の上限（既定 64、1 以上必須）
        [Mold("Notices/Banner")]
        PooledFactory<Action<BannerContent>> bannerPool;

        public void SpawnConfigure(SpawnerBuilder builder)
        {
            builder.Register().Inject(out dialogFactory);
            builder.Register().Inject(out bannerPool, maxRetained: 32);
        }

        public void ShowBanner(string title, Color color)
        {
            bannerPool.Spawn(new BannerContent { Title = title, AccentColor = color });
        }

        public NoticeDialogHandle OpenModal(BannerContent content)
        {
            return dialogFactory.Spawn(content);
        }
    }
}
```

### `[MoldArgument]` と `TDelegate` の契約ルール

- **引数個数**: **0〜3 個**（4 個以上は 1 つの `struct` にまとめる。まとめた型はシリアライズ可能にする。下の「引数の型は、できるだけシリアライズ可能にする」を参照）。
- **同型の重複禁止**: DI コンテナ内で型ごとに解決するため、同じ型（例: `int` 2 個）は指定できません。意味ごとの型で包みます。
- **予約型**: `LifetimeArguments` と `LifecycleEventHub` は指定不可。
- **型集合の照合**: `[MoldArgument]` の型集合と `Factory` デリゲート引数の型集合は Rebuild・Play 前・ビルド前に一致検査されます（順番違いは許容）。

| 引数個数 | 戻り値なし（`Action` 系） | 戻り値あり（`Func` 系） |
|---|---|---|
| **0引数** | `Action` | `Func<TResult>` |
| **1引数** | `Action<T1>` | `Func<T1, TResult>` |
| **2引数** | `Action<T1, T2>` | `Func<T1, T2, TResult>` |
| **3引数** | `Action<T1, T2, T3>` | `Func<T1, T2, T3, TResult>` |

- **`Func` の戻り値**: 7 段階の使用開始完了直後に子スコープから `Resolve<TResult>()` されます。未登録で失敗した場合は生成個体が自動破棄され例外が送出されます。
- **同じ Spawner 内に同一型の Factory フィールドが複数ある場合**: `Inject` の第2引数に `nameof(フィールド名)` を渡して区別します。

```csharp
[Mold("Notices/InfoBanner")] PooledFactory<Action<BannerContent>> infoBanner;
[Mold("Notices/WarnBanner")] PooledFactory<Action<BannerContent>> warnBanner;

public void SpawnConfigure(SpawnerBuilder builder)
{
    builder.Register().Inject(out infoBanner, nameof(infoBanner), maxRetained: 16);
    builder.Register().Inject(out warnBanner, nameof(warnBanner), maxRetained: 8);
}
```

### 引数の型は、できるだけシリアライズ可能にする {#serializable-arguments}

`Factory` / `PooledFactory` の引数は、どんな型でも渡せます。ただし、**`Mold` をシーンに直接置く（Placed Mold）ときは、引数を Inspector から入力する**ので、Unity がシリアライズできる型でなければなりません。非シリアライズの型（C# の `record`、インターフェース、コンストラクタ引数だけで作る `class` など）の引数を持つ Mold をシーンに置くと、Console にエラーが出ます（[§2](#placed-molds) 参照）。

そのため、次のように実装しておくことを推奨します。

- 引数は `[Serializable]` を付けた `struct` / `class` に、`public` フィールド（または `[SerializeField]`）で値を持たせる。
- 中身には、数値・`string`・`bool`・列挙型・`Color`・`Vector3` などの Unity が扱える型と、`Texture2D` や `ScriptableObject` などの `UnityEngine.Object` の参照を使う。

```csharp
// 推奨: シリアライズ可能。Factory からも、シーンへの配置（Inspector 入力）からも使える
[Serializable]
public struct BallSpec
{
    public Texture2D Texture;
    public float Bounciness;
}

// Factory 専用: record は Unity がシリアライズしないので、シーンには置けない
public sealed record BallSpecRecord(Texture2D Texture, float Bounciness);
```

Factory でしか生成しない Mold なら `record` でも動きますが、あとからシーンへ置きたくなったときに、引数の型を作り直すことになります。

---

## 2. シーン直接配置 `Mold`（Placed Molds） {#placed-molds}

固定レイアウト画面やステージ基盤は、Spawner を書かず Prefab を直接シーンへ配置できます。

```mermaid
flowchart TB
    Scene["シーン読み込み"] --> Root["RootLifetimeScope 自動構築"]
    Root --> P1["シーン直下の配置 Mold\n(親 = RootLifetimeScope)"]
    P1 --> P2["配置 Mold 配下に置いた別 Mold\n(親 = 最寄りの親配置 Mold)"]
```

1. **起動対象**: シーン起動時に `activeInHierarchy == true` の配置 `Mold` だけがそのままの `Transform` で起動します。
2. **Inspector 引数入力**: シーン上の `MoldMetadata` に表示される入力スロットをすべて入力済みにします（数値 `0` や `false` を意図して渡す場合は左チェックをオン）。
3. **非シリアライズ引数は配置不可**: C# `record` やインターフェース等の引数を持つ `Mold` は Factory 専用です。誤ってシーンへ置くと静止 0.3 秒後に Console エラーが出ます。
4. **部品の追加禁止**: シーン側のオーバーライドとして `MonoBehaviour` を後から追加せず、元の `Mold` Prefab 側へ追加してください。
5. **Prefab 内入れ子との違い**: Prefab アセット内部への別 `Mold` 入れ子は禁止ですが、シーン階層上で配置 `Mold` の子に別の配置 `Mold` を並べるのは正式対応です。

---

## 3. `ViewBinding` による Editor 表示プレビュー

`IViewBindable` と `ViewBinding.Of(...)` を実装すると、実行時の表示更新と**再生なしの Editor プレビュー**を共通化できます。

::: warning 実装時の 2 つの制約
1. `View` ゲッター直下で DI フィールドを読まず、必ず `source: () => content` のラムダ内で読むこと（Editor 事前生成時にも型抽出のため `View` が参照されます）。
2. 1 つの `MonoBehaviour` に `IViewBindable` と `IViewUpdatable` を併用しないこと。また `source` が返す型は Unity Inspector でシリアライズ可能な型にすること。
:::

- **Prefab モードで確認**: Prefab を開き、ルートの `MoldMetadata` Inspector の **View inputs**（表示入力）へ値を入れて **Preview** のトグルをオンにします（元 Prefab を汚染しない一時複製が表示され、保存・再生・コンパイル時に自動で片付きます）。
- **シーン配置 Mold を一括確認**: **SPELs-DIecast > Preview > Show placed Molds in open scenes**（解除は **Hide all previews**）。※Editor 表示プレビューの Inspector 実操作・Scene ビュー動作はプロジェクト環境差を含め確認を継続中です。

---

## 4. `MoldObjects.Load` と未登録パスの確認

`MoldObjects.Load("Notices/Banner")` は、現在読み込み中のシーンカタログから論理パスに対応する元 Prefab アセット参照を同期取得します（`Instantiate` は行いません）。

- 文字列引数だけでは到達性収集の起点にならないため、`[Mold]` 経由で到達可能なパスに対して使います（加算シーン読み込み時は各シーンのカタログが統合されます）。
- 未登録エラーが出た場合は、**SPELs-DIecast > Mold catalog** を開き、対象シーンのカタログに該当パスが載っているか、また `[Mold("...")]` のパス（拡張子なし・大文字小文字一致）を確認してください。

---

## 5. ルートをスコープにする（`1.4.0+`） {#root-scope}

`MoldMetadata` の Inspector の **Use root as scope** を on にすると、`Factory` で生成した個体は、ルートの GameObject にスコープが付きます。off（既定）では、スコープ用の GameObject を作り、その下に個体を置きます。シーンに置いた Mold は、どちらの設定でもルートがスコープです。

| | off（既定） | on |
|---|---|---|
| 生成される階層 | 親の Lifetime の下にスコープ、その下に個体 | 生成元の表示親の下に個体だけ |
| 診断ウィンドウの名前 | スコープ型の名前 | 個体の名前 |
| 生成元の表示親の子 | 増えない | 末尾に `[SPELs-DIecast] Spawn Holder` が 1 つ付く（個体の兄弟の番号は変わらない） |

on のときは、個体の `Transform` を親にたどる処理や、階層を名前で探す処理、表示親の子の数を数える処理を確認してください。全 Mold をまとめて on にするメニューは **SPELs-DIecast > Use the root as the scope in all Molds** です。

## 6. コードから Mold を作る（`1.4.0+`） {#authoring}

`DIecast.Editor.MoldAuthoring` は Edit Mode 専用です。部品の追加、参照の設定、事前生成までを 1 回の保存で行い、途中で失敗したときは何も保存しません。

```csharp
string path = MoldAuthoring.Create("UI/Popup", typeof(PopupLifetime), root =>
{
    var view = new GameObject("View");
    view.transform.SetParent(root.transform, false);
    var label = view.AddComponent<TextMesh>();
    var popup = root.AddComponent<Popup>();
    MoldAuthoring.SetReference(popup, "label", label);
});
```

| 操作 | 内容 |
|---|---|
| `Create(moldPath, scopeType, build)` | Mold を新しく作り、資産パスを返す。同じパスに Prefab があれば [`SPELS0120`](/errors#spels0120) |
| `Edit(moldPath, edit)` | ある Mold を直す。無ければ [`SPELS0121`](/errors#spels0121) |
| `Plan(moldPath, scopeType, build)` | 何も保存せず、起こる変更と止まる理由を返す |
| `SetReference(component, field, target)` | シリアライズされた参照を設定する。項目が無い、型が合わないときは [`SPELS0122`](/errors#spels0122) |
| `GenerateScripts(moldPath, options)` | Lifetime のクラスを 1 回だけ書き出し、コンパイルの後でスコープ型に設定する。同じ名前のファイルや型があれば [`SPELS0124`](/errors#spels0124) |
| `RebuildOpenScenes()` | メニューの **Rebuild open scenes** と同じ（`1.5.0+`） |
| `PrepareBuild(scenePaths)` | Build Settings にないシーンを `BuildPipeline.BuildPlayer` に渡す前に呼ぶ（`1.5.0+`） |

Project ウィンドウの **Assets > Create > SPELs-DIecast > Mold** でも、空の Mold を作れます。一覧・作成・検査・スクリプトの生成は、**SPELs-DIecast > Mold catalog** ウィンドウからもできます。

## 7. テストで生成する（`1.4.0+`） {#testing}

`DIecast.Testing` は、PlayMode のテストから Mold を生成して終わらせる最小の道具です。使うには、テストの asmdef の参照に `DIecast.Testing` を足し、`Packages/manifest.json` に `"testables": ["com.stonekiln.spels-diecast"]` を書きます（書かないと `DIecast.Testing` はコンパイルされません。テスト以外のビルドには含まれません）。asmdef を使わないプロジェクトの `Editor` フォルダのテストからは、参照を足さずに使えます（`1.5.0+`）。ゲーム本体のコードから使うと、コンパイルエラー [`SPELS0127`](/errors#spels0127) になります。

```csharp
using var host = new MoldTestHost(builder => builder.RegisterEvent<HitEvent>());
using var hits = new EventRecorder<HitEvent>(host.Resolve<EventPort<HitEvent>>());

SpawnedMold target = host.Spawn(targetPrefab, new TargetOrder(3));
target.Resolve<Target>().Damage(3);

Assert.AreEqual(1, hits.Events.Count);
target.End();
```

`Dispose` で、親と生成した個体をまとめて破棄します。

Mold がさらに別の Mold を生成する場合は、`MoldTestHost.WithCatalog(catalog, register)`（`1.5.0+`）で作り、そのシーンの生成されたカタログ（`Catalog_*.asset`）を `ScriptableObject` として渡します。

### Mold を作らずに部品を試す（`1.5.0+`） {#component-test-host}

`ComponentTestHost` は、コードで組んだ GameObject の部品を、1 つの個体として使い回します。引数は `Begin` で渡し、`End`（または部品が発行する EndRequest）で使用を終えます。`PooledFactory` で返して借り直したときと同じ順で、部品が呼ばれます。

```csharp
using var host = new ComponentTestHost(cardObject, builder => builder.RegisterEventHub<CardEventHub>());
host.Begin(firstSkill);
host.End();
host.Begin(secondSkill);
Assert.AreEqual(LifecycleState.Active, host.State);
```

SPELs のインターフェイスを持つ部品は自動で登録します。それ以外の部品は `register` で登録してください。Factory を持つ部品は扱えないので、`MoldTestHost` を使います。
