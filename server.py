#!/usr/bin/env python3
"""Simple HTTP server for PWA testing with correct MIME types"""
import http.server
import socketserver
import os

class PWAHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=os.path.dirname(os.path.abspath(__file__)), **kwargs)
    
    def end_headers(self):
        # CORS for service worker
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Service-Worker-Allowed', '/')
        super().end_headers()
    
    def guess_type(self, path):
        mimetype = super().guess_type(path)
        # Fix MIME types for PWA
        if path.endswith('.js'):
            return 'application/javascript'
        if path.endswith('.json'):
            return 'application/json'
        if path.endswith('.webmanifest'):
            return 'application/manifest+json'
        if path.endswith('.png'):
            return 'image/png'
        if path.endswith('.css'):
            return 'text/css'
        if path.endswith('.html'):
            return 'text/html; charset=utf-8'
        return mimetype

if __name__ == '__main__':
    PORT = 8080
    os.chdir(os.path.dirname(os.path.abspath(__file__)))
    
    with socketserver.TCPServer(("", PORT), PWAHandler) as httpd:
        print(f"🃏 Преферанс Гусарик — PWA сервер")
        print(f"📱 Откройте: http://localhost:{PORT}")
        print(f"🌐 Для телефона: http://ВАШ_IP:{PORT}")
        print(f"⏹  Ctrl+C для остановки")
        try:
            httpd.serve_forever()
        except KeyboardInterrupt:
            print("\n👋 Сервер остановлен")