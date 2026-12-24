import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Home } from './pages/Home';
import { ProjectPage } from './pages/ProjectPage';
import { ResearchDirectory } from './pages/ResearchDirectory';
import './index.css';

export function App({ mode = 'projects' }) {
  return (
    <BrowserRouter>
      <div className="projects-app">
        <div className="page-shell">

          <Routes>
            <Route path="/projects" element={<Home mode="projects" />} />
            <Route path="/our-rnd-fund" element={<Navigate to="/projects/research-plus#rd-grant" replace />} />
            <Route path="/projects/research-directory" element={<ResearchDirectory />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="/accelerator-incubator" element={<Home mode="accelerator" />} />
            <Route path="/accelerators-incubators" element={<Home mode="accelerator" />} />
            <Route path="/grant-investment" element={<Home mode="grant-investment" />} />
            <Route path="/grants-investments" element={<Home mode="grant-investment" />} />
            <Route path="/projects/*" element={<Navigate to="/projects" replace />} />
            <Route
              path="*"
              element={
                <Navigate
                  to={
                    mode === 'accelerator'
                      ? '/accelerator-incubator'
                      : mode === 'grant-investment'
                        ? '/grant-investment'
                        : '/projects'
                  }
                  replace
                />
              }
            />
          </Routes>

        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
