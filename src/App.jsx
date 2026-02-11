import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Box, TextField, Button, Typography, Paper, 
  CssBaseline, Container, Link, IconButton, AppBar, Toolbar 
} from '@mui/material';
import { createTheme, ThemeProvider } from '@mui/material/styles';
import SendIcon from '@mui/icons-material/Send';
import DeleteIcon from '@mui/icons-material/Delete';
import LogoutIcon from '@mui/icons-material/Logout';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import LightModeIcon from '@mui/icons-material/LightMode';
import ReactMarkdown from 'react-markdown';
import axios from 'axios';

function App() {
  // --- STATE MANAGEMENT ---
  const [token, setToken] = useState(localStorage.getItem('syfun_token'));
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegistering, setIsRegistering] = useState(false);
  
  // Theme State
  const [mode, setMode] = useState(localStorage.getItem('syfun_theme') || 'light');

  // Chat State
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef(null);

  const API_URL = "https://syfun-server.onrender.com/api";

  // --- THEME ENGINE ---
  const toggleTheme = () => {
      const newMode = mode === 'light' ? 'dark' : 'light';
      setMode(newMode);
      localStorage.setItem('syfun_theme', newMode);
  };

  const theme = useMemo(() => createTheme({
    palette: {
      mode: mode,
      background: { 
          default: mode === 'light' ? '#f4f4f9' : '#121212',
          paper: mode === 'light' ? '#ffffff' : '#1e1e1e'
      },
      primary: { main: mode === 'light' ? '#333333' : '#90caf9' },
      secondary: { main: '#555555' },
    },
    typography: {
      fontFamily: '"Roboto", "Helvetica", "Arial", sans-serif',
      h6: { fontWeight: 700 }
    },
    components: {
      MuiPaper: { styleOverrides: { root: { borderRadius: 12 } } }
    }
  }), [mode]);

  // --- AUTH FUNCTIONS ---
  const handleAuth = async () => {
    const endpoint = isRegistering ? '/register' : '/login';
    try {
      const res = await axios.post(`${API_URL}${endpoint}`, { username, password });
      if (!isRegistering) {
        setToken(res.data.accessToken);
        localStorage.setItem('syfun_token', res.data.accessToken);
      } else {
        setIsRegistering(false); 
        alert("Account created! Please login.");
      }
    } catch (err) {
      alert("Error: " + (err.response?.data || "Server error"));
    }
  };

  const logout = () => {
      setToken(null);
      localStorage.removeItem('syfun_token');
      setMessages([]);
  };

  // --- CHAT FUNCTIONS ---
  const loadHistory = async () => {
      try {
          const res = await axios.get(`${API_URL}/history`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          setMessages(res.data);
      } catch (e) { 
        console.error("History load failed", e); 
      }
  };

  useEffect(() => { if (token) loadHistory(); }, [token]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;
    
    // Optimistic UI Update
    const userMsg = { role: 'user', text: input };
    setMessages(prev => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await axios.post(`${API_URL}/chat`, 
        { message: userMsg.text },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setMessages(prev => [...prev, { role: 'model', text: res.data.reply }]);
    } catch (error) {
      if(error.response?.status === 403) logout();
      else alert("Syfun connection error.");
    }
    setLoading(false);
  };

  const clearMemory = async () => {
      if(!window.confirm("Are you sure? This deletes your entire story history.")) return;
      await axios.delete(`${API_URL}/history`, { headers: { Authorization: `Bearer ${token}` } });
      setMessages([]);
  };

  // Fix: onKeyPress is deprecated, use onKeyDown
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') {
      handleSend();
    }
  };

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, loading]);

  // --- RENDER ---
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      
      {!token ? (
        // === LOGIN SCREEN ===
        <Container maxWidth="xs" sx={{ height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Paper elevation={4} sx={{ p: 4, width: '100%', textAlign: 'center' }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
                 <Typography variant="h4" sx={{ fontWeight: 'bold', letterSpacing: 2 }}>SYFUN</Typography>
                 <IconButton onClick={toggleTheme}>
                    {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
                 </IconButton>
            </Box>
           
            <TextField 
              fullWidth margin="normal" label="Username" variant="outlined"
              onChange={e => setUsername(e.target.value)} 
            />
            <TextField 
              fullWidth margin="normal" label="Password" type="password" variant="outlined"
              onChange={e => setPassword(e.target.value)} 
            />
            <Button 
              fullWidth variant="contained" size="large" sx={{ mt: 3, mb: 2 }}
              onClick={handleAuth}
            >
              {isRegistering ? "Create Account" : "Enter Syfun"}
            </Button>
            <Link component="button" variant="body2" onClick={() => setIsRegistering(!isRegistering)}>
                {isRegistering ? "Back to Login" : "New User? Register"}
            </Link>
          </Paper>
        </Container>
      ) : (
        // === CHAT SCREEN ===
        <Box sx={{ height: '100vh', display: 'flex', flexDirection: 'column' }}>
            <AppBar position="static" color="inherit" elevation={1}>
                <Toolbar>
                    <Typography variant="h6" sx={{ flexGrow: 1, letterSpacing: 1 }}>SYFUN</Typography>
                    <IconButton onClick={toggleTheme} color="inherit">
                        {mode === 'light' ? <DarkModeIcon /> : <LightModeIcon />}
                    </IconButton>
                    <IconButton onClick={clearMemory} title="Wipe Memory" color="inherit"><DeleteIcon /></IconButton>
                    <IconButton onClick={logout} title="Logout" color="inherit"><LogoutIcon /></IconButton>
                </Toolbar>
            </AppBar>

            <Box sx={{ flex: 1, overflowY: 'auto', p: 3, display: 'flex', flexDirection: 'column', gap: 2 }}>
                {messages.length === 0 && (
                    <Typography sx={{textAlign:'center', opacity: 0.5, mt:10}}>
                        Syfun is listening. Start your story.
                    </Typography>
                )}
                {messages.map((msg, i) => (
                    <Box key={i} sx={{ 
                        alignSelf: msg.role === 'user' ? 'flex-end' : 'flex-start',
                        maxWidth: '85%'
                    }}>
                        <Paper sx={{ 
                            p: 2, 
                            px: 3,
                            bgcolor: msg.role === 'user' ? (mode === 'light' ? '#222' : '#ffffff') : 'background.paper',
                            color: msg.role === 'user' ? (mode === 'light' ? '#fff' : '#000') : 'text.primary',
                            border: msg.role === 'user' ? 'none' : '1px solid',
                            borderColor: 'divider'
                        }}>
                            {msg.role === 'user' ? (
                                <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>{msg.text}</Typography>
                            ) : (
                                <Box sx={{ 
                                    '& p': { m: 0, mb: 1 },
                                    '& ul, & ol': { pl: 2 },
                                    '& code': { bgcolor: 'action.hover', p: 0.5, borderRadius: 1, fontFamily: 'monospace' } 
                                }}>
                                    <ReactMarkdown>{msg.text}</ReactMarkdown>
                                </Box>
                            )}
                        </Paper>
                    </Box>
                ))}
                {loading && <Typography variant="caption" sx={{ ml: 2, fontStyle: 'italic', opacity: 0.7 }}>Syfun is thinking...</Typography>}
                <div ref={messagesEndRef} />
            </Box>

            <Box sx={{ p: 2, borderTop: '1px solid', borderColor: 'divider', display: 'flex', gap: 1, bgcolor: 'background.default' }}>
                <TextField 
                    fullWidth placeholder="Write..." variant="outlined" size="small"
                    value={input} onChange={e => setInput(e.target.value)}
                    onKeyDown={handleKeyDown} 
                    sx={{ bgcolor: 'background.paper' }}
                />
                <Button variant="contained" onClick={handleSend} sx={{ minWidth: 50 }}>
                    <SendIcon fontSize="small"/>
                </Button>
            </Box>
        </Box>
      )}
    </ThemeProvider>
  );
}

export default App;