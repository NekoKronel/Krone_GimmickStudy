// 描画中の予期しないエラーでサイト全体が真っ白にならないようにする
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { STORAGE_PREFIX, clearAllStorage } from '../lib/store';

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<{ children: ReactNode; resetKey?: string }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[Gimmick Encyclopedia] 表示エラー', error, info.componentStack);
  }

  componentDidUpdate(prev: { resetKey?: string }) {
    // ページを移動したらエラー表示を解除する
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  private backup = () => {
    const data: Record<string, string | null> = {};
    try {
      for (const k of Object.keys(localStorage)) if (k.startsWith(STORAGE_PREFIX)) data[k] = localStorage.getItem(k);
    } catch {
      /* noop */
    }
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
    a.download = 'vge-raw-backup.json';
    a.click();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="mx-auto max-w-xl py-12" role="alert">
        <h1 className="text-xl font-black text-red-300">ページを表示できませんでした</h1>
        <p className="mt-2 text-sm text-ink-300">
          表示中にエラーが発生しました。ブラウザに保存されたデータ（編集データなど）が原因の可能性があります。
        </p>
        <pre className="mt-3 overflow-x-auto rounded-lg bg-ink-900 p-3 text-xs text-red-200">{this.state.error.message}</pre>
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          <a href="#/" onClick={() => this.setState({ error: null })} className="rounded-lg bg-violet-600 px-4 py-2 font-semibold text-white">ホームへ戻る</a>
          <button type="button" onClick={this.backup} className="rounded-lg border border-ink-600 px-4 py-2 text-ink-100">保存データをファイルに退避</button>
          <button
            type="button"
            onClick={() => {
              if (confirm('このブラウザに保存されたデータ（お気に入り・履歴・比較・編集データ）をすべて消去して再読み込みします。先に「保存データをファイルに退避」をおすすめします。よろしいですか？')) {
                clearAllStorage();
                location.reload();
              }
            }}
            className="rounded-lg border border-red-500/50 px-4 py-2 text-red-300"
          >
            保存データを消去して再読み込み
          </button>
        </div>
      </div>
    );
  }
}
