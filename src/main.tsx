import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter, Route, Routes } from 'react-router-dom';
import './index.css';
import { StoreProvider } from './lib/store';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { TechListPage } from './pages/TechListPage';
import { TechDetailPage } from './pages/TechDetailPage';
import { PurposesPage, PurposeDetailPage } from './pages/PurposesPage';
import { GimmicksPage, GimmickDetailPage, GimmickBuilderPage } from './pages/GimmicksPage';
import { ComparePage } from './pages/ComparePage';
import { FavoritesPage } from './pages/FavoritesPage';
import { DataPage } from './pages/DataPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { AboutPage } from './pages/AboutPage';

// HashRouter: サーバー設定なしで dist をどこに置いても（ファイル直開き以外）動くようにする
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <StoreProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="techs" element={<TechListPage />} />
            <Route path="tech/:id" element={<TechDetailPage />} />
            <Route path="purposes" element={<PurposesPage />} />
            <Route path="purposes/:id" element={<PurposeDetailPage />} />
            <Route path="gimmicks" element={<GimmicksPage />} />
            <Route path="gimmicks/new" element={<GimmickBuilderPage />} />
            <Route path="gimmicks/:id/edit" element={<GimmickBuilderPage />} />
            <Route path="gimmicks/:id" element={<GimmickDetailPage />} />
            <Route path="compare" element={<ComparePage />} />
            <Route path="favorites" element={<FavoritesPage />} />
            <Route path="data" element={<DataPage />} />
            <Route path="about" element={<AboutPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </HashRouter>
    </StoreProvider>
  </StrictMode>,
);
