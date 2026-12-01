import { Link } from 'react-router-dom';
import { SearchBox } from '../components/SearchBox';

export function NotFoundPage({ message }: { message?: string }) {
  return (
    <div className="mx-auto max-w-xl py-16 text-center">
      <h1 className="text-5xl font-black text-ink-600">404</h1>
      <p className="mt-3 text-ink-300">{message ?? 'ページが見つかりませんでした。'}</p>
      <div className="mt-6"><SearchBox /></div>
      <Link to="/" className="mt-6 inline-block text-sm text-violet-300 hover:underline">ホームへ戻る</Link>
    </div>
  );
}
