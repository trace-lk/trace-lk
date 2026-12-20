import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Home } from './pages/Home';
import { ProjectPage } from './pages/ProjectPage';
import './index.css';

export function App() {
  return (
    <BrowserRouter>
      <div className="projects-app">
        <div className="page-shell">

          <Routes>
            <Route path="/projects" element={<Home />} />
            <Route path="/our-rnd-fund" element={<Navigate to="/projects/research-plus#rd-grant" replace />} />
            <Route path="/projects/:slug" element={<ProjectPage />} />
            <Route path="/projects/*" element={<Navigate to="/projects" replace />} />
          </Routes>

        </div>
      </div>
    </BrowserRouter>
  );
}

export default App;
