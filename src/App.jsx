import React from 'react';
import { Routes, Route, Link } from 'react-router-dom';
import Landing from './pages/Landing.jsx';
import Owner from './pages/Owner.jsx';
import Tenant from './pages/Tenant.jsx';

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/espace" element={<Owner />} />
        <Route path="/locataire/:token" element={<Tenant />} />
        <Route path="*" element={
          <div className="page-center">
            <h2>Page introuvable</h2>
            <Link className="btn" to="/">Retour à l'accueil</Link>
          </div>
        } />
      </Routes>
    </>
  );
}
