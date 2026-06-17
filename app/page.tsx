'use client';

import React, { useState, useEffect } from 'react';
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';
const supabase = createClient(supabaseUrl, supabaseAnonKey);

interface FileItem {
  name: string;
  extension: string;
  size: string;
  url: string;
}

interface MilanoteCard {
  id: string;
  type: 'note' | 'todo' | 'folder';
  title: string;
  content?: string;
  folderFiles?: FileItem[];
  todos?: { id: string; text: string; done: boolean }[];
}

export default function Home() {
  const [user, setUser] = useState<any>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authLoading, setAuthLoading] = useState(false);

  const [cards, setCards] = useState<MilanoteCard[]>([]);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // 🔐 CHECK USER AUTH STATE
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    return () => subscription.unsubscribe();
  }, []);

  // 🔄 FETCH CARDS MULA SA SUPABASE
  useEffect(() => {
    if (!user) return;
    
    const loadCloudDashboard = async () => {
      const { data, error } = await supabase.storage.from('brand-assets').list('', { limit: 100 });
      if (data && !error) {
        const cloudFiles: FileItem[] = data.map(f => {
          const ext = f.name.split('.').pop()?.toLowerCase() || '';
          const { data: urlData } = supabase.storage.from('brand-assets').getPublicUrl(f.name);
          return {
            name: f.name,
            extension: ext,
            size: (f.metadata?.size ? (f.metadata.size / 1024).toFixed(0) + ' KB' : 'Unknown'),
            url: urlData.publicUrl
          };
        });

        setCards([
          {
            id: 'cloud-folder-1',
            type: 'folder',
            title: '📦 Shared Assets',
            folderFiles: cloudFiles
          }
        ]);
      }
    };

    loadCloudDashboard();
    const interval = setInterval(loadCloudDashboard, 10000);
    return () => clearInterval(interval);
  }, [user]);

  // 🔑 AUTH FUNCTIONS
  const handleAuth = async (type: 'login' | 'signup') => {
    if (!email || !password) return alert('Paki-fill up ang email at password.');
    setAuthLoading(true);
    
    const { data, error } = type === 'login' 
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });

    setAuthLoading(false);
    if (error) alert(`Error: ${error.message}`);
    else if (type === 'signup') alert('Success! Paki-check ang email mo para sa confirmation link bago mag-login.');
  };

  const handleLogout = async () => {
    await supabase.auth.signOut();
    setCards([]);
  };

  // ☁️ FILE UPLOAD
  const processUploadedFiles = async (fileList: FileList) => {
    if (!user) return;
    setIsUploading(true);
    const filesArray = Array.from(fileList);

    for (const file of filesArray) {
      const cleanName = file.name.replace(/[^a-zA-Z0-9.]/g, '_');
      
      const { error } = await supabase.storage
        .from('brand-assets')
        .upload(`${Date.now()}_${cleanName}`, file);

      if (error) {
        console.error('Upload Error:', error.message);
        alert(`Hindi nai-upload ang ${file.name}: ${error.message}`);
      }
    }
    
    setIsUploading(false);
    window.location.reload();
  };

  const getFileIcon = (ext: string) => {
    switch(ext) {
      case 'pdf': return { icon: '📕', color: '#e63946' };
      case 'xlsx': case 'xls': case 'csv': return { icon: '🟢', color: '#2d6a4f' };
      case 'pptx': case 'ppt': return { icon: '📙', color: '#e65c00' };
      case 'docx': case 'doc': return { icon: '📘', color: '#0066cc' };
      case 'ai': return { icon: '🟨', color: '#ffb300' };
      default: return { icon: '📄', color: '#495057' };
    }
  };

  // 🛑 SCREEN 1: SIGN IN SCREEN
  if (!user) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', backgroundColor: '#faf8f5', justifyContent: 'center', alignItems: 'center', fontFamily: 'system-ui, sans-serif' }}>
        <div style={{ width: '100%', maxWidth: '400px', padding: '40px', background: '#fff', borderRadius: '16px', boxShadow: '0 10px 30px rgba(44,37,32,0.06)', border: '1px solid #ebdcd0', textAlign: 'center' }}>
          <div style={{ width: '50px', height: '50px', borderRadius: '12px', backgroundColor: '#2c2520', color: '#fff', display: 'flex', justifyContent: 'center', alignItems: 'center', fontWeight: 'bold', fontSize: '20px', margin: '0 auto 20px auto' }}>O</div>
          <h2 style={{ fontFamily: 'Georgia, serif', color: '#2c2520', fontSize: '26px', marginBottom: '4px', letterSpacing: '-0.5px' }}>OATH SKINCARE PH</h2>
          <p style={{ color: '#8a827c', fontSize: '13px', marginBottom: '30px' }}>Secure Sign In</p>
          
          <div style={{ textAlign: 'left', marginBottom: '16px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#544c46', display: 'block', marginBottom: '6px' }}>Email</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ebdcd0', borderRadius: '8px', outline: 'none', fontSize: '14px' }} placeholder="name@company.com" />
          </div>

          <div style={{ textAlign: 'left', marginBottom: '24px' }}>
            <label style={{ fontSize: '12px', fontWeight: '600', color: '#544c46', display: 'block', marginBottom: '6px' }}>Password</label>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} style={{ width: '100%', padding: '12px', border: '1px solid #ebdcd0', borderRadius: '8px', outline: 'none', fontSize: '14px' }} placeholder="••••••••" />
          </div>

          <button onClick={() => handleAuth('login')} disabled={authLoading} style={{ width: '100%', padding: '14px', backgroundColor: '#2c2520', color: '#fff', border: 'none', borderRadius: '8px', fontWeight: '600', fontSize: '14px', cursor: 'pointer', marginBottom: '12px' }}>
            {authLoading ? 'Signing In...' : 'Sign In'}
          </button>
          
          <button onClick={() => handleAuth('signup')} disabled={authLoading} style={{ width: '100%', padding: '12px', backgroundColor: 'transparent', color: '#544c46', border: '1px solid #ebdcd0', borderRadius: '8px', fontWeight: '600', fontSize: '13px', cursor: 'pointer' }}>
            Create Account
          </button>
        </div>
      </div>
    );
  }

  // 🚀 SCREEN 2: MAIN DASHBOARD
  return (
    <div 
      style={{ display: 'flex', backgroundColor: '#fcfbf9', minHeight: '100vh', fontFamily: 'system-ui, sans-serif' }}
      onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
      onDragLeave={() => setIsDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragOver(false);
        if (e.dataTransfer.files) processUploadedFiles(e.dataTransfer.files);
      }}
    >
      {/* DRAG OVER OVERLAY */}
      {isDragOver && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(44, 37, 32, 0.08)', border: '4px dashed #2c2520', zIndex: 99, display: 'flex', justifyContent: 'center', alignItems: 'center', pointerEvents: 'none' }}>
          <div style={{ background: '#fff', padding: '20px 40px', borderRadius: '50px', fontWeight: 'bold', color: '#2c2520', fontSize: '18px' }}>
            🚀 Drop files to upload to OATH SKINCARE PH
          </div>
        </div>
      )}

      {/* SIDEBAR */}
      <aside style={{ width: '80px', backgroundColor: '#ffffff', borderRight: '1px solid #ebdcd0', display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '25px 0', position: 'fixed', height: '100vh', zIndex: 10 }}>
        <div style={{ width: '40px', height: '40px', borderRadius: '10px', backgroundColor: '#2c2520', display: 'flex', justifyContent: 'center', alignItems: 'center', color: '#fff', fontWeight: 'bold', fontSize: '16px', marginBottom: '35px' }}>O</div>
        
        <label style={sidebarBtnStyle}>
          <span style={{ fontSize: '24px' }}>📤</span>
          <span style={sidebarLabelStyle}>Upload</span>
          <input type="file" multiple onChange={(e) => e.target.files && processUploadedFiles(e.target.files)} style={{ display: 'none' }} />
        </label>

        <div style={{ flex: 1 }} />

        <button onClick={handleLogout} style={{ ...sidebarBtnStyle, marginTop: 'auto' }} title="Sign Out">
          <span style={{ fontSize: '20px' }}>🚪</span>
          <span style={sidebarLabelStyle}>Sign Out</span>
        </button>
      </aside>

      {/* MAIN VIEW */}
      <main style={{ flex: 1, marginLeft: '80px', padding: '50px 60px' }}>
        <header style={{ marginBottom: '40px', borderBottom: '1px solid #ebdcd0', paddingBottom: '25px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <div>
            <h1 style={{ fontSize: '34px', fontWeight: '800', color: '#2c2520', fontFamily: 'Georgia, serif', letterSpacing: '-0.5px' }}>OATH SKINCARE PH</h1>
            <p style={{ fontSize: '12px', color: '#8a827c', marginTop: '6px' }}>User: <b>{user.email}</b></p>
          </div>
          {isUploading && (
            <div style={{ padding: '8px 16px', backgroundColor: '#2c2520', color: 'white', fontSize: '12px', borderRadius: '20px', fontWeight: 'bold' }}>
              🔄 Uploading files...
            </div>
          )}
        </header>

        {/* STORAGE GRID */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(350px, 1fr))', gap: '30px', alignItems: 'start' }}>
          {cards.map((card) => (
            <div key={card.id} style={{ background: '#ffffff', borderRadius: '14px', boxShadow: '0 4px 24px rgba(44,37,32,0.03)', border: '1px solid #e3deda', overflow: 'hidden' }}>
              
              {card.type === 'folder' && (
                <div>
                  <div style={{ padding: '20px 24px', backgroundColor: '#faf8f5', borderBottom: '1px solid #f0ede9', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '22px' }}>📂</span>
                      <span style={{ fontWeight: '700', fontSize: '15px', color: '#2c2520' }}>{card.title}</span>
                    </div>
                    <span style={{ fontSize: '11px', backgroundColor: '#ebe6e1', color: '#544c46', padding: '3px 10px', borderRadius: '12px', fontWeight: 'bold' }}>{card.folderFiles?.length} files</span>
                  </div>

                  <div style={{ padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: '8px', maxHeight: '450px', overflowY: 'auto' }}>
                    {card.folderFiles && card.folderFiles.length > 0 ? (
                      card.folderFiles.map((file, idx) => {
                        const meta = getFileIcon(file.extension);
                        return (
                          <div key={idx} onClick={() => window.open(file.url, '_blank')} style={{ display: 'flex', alignItems: 'center', padding: '10px 12px', borderRadius: '10px', border: '1px solid #f2eee9', backgroundColor: '#faf9f7', cursor: 'pointer' }} onMouseEnter={(e)=>e.currentTarget.style.backgroundColor='#f5f2ee'} onMouseLeave={(e)=>e.currentTarget.style.backgroundColor='#faf9f7'}>
                            <span style={{ fontSize: '22px', marginRight: '12px' }}>{meta.icon}</span>
                            <div style={{ flex: 1, overflow: 'hidden', marginRight: '10px' }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: '#2c2520', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{file.name.substring(14)}</div>
                              <div style={{ fontSize: '11px', color: '#8a827c' }}>{file.size} • Open file ↗</div>
                            </div>
                          </div>
                        );
                      })
                    ) : (
                      <div style={{ textAlign: 'center', padding: '30px 0', color: '#8a827c', fontSize: '13px' }}>
                        No assets uploaded yet. Drop brand items here!
                      </div>
                    )}
                  </div>
                </div>
              )}

            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

const sidebarBtnStyle: React.CSSProperties = { background: 'none', border: 'none', width: '64px', height: '64px', borderRadius: '12px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', marginBottom: '14px', cursor: 'pointer' };
const sidebarLabelStyle: React.CSSProperties = { fontSize: '11px', color: '#8a827c', marginTop: '5px', fontWeight: '600' };