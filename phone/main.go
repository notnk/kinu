// KINU's private network listener. No host network ports or public tunnels.
package main

import (
	"bytes"
	"context"
	"crypto/rand"
	"crypto/subtle"
	"encoding/hex"
	"encoding/json"
	"io"
	"log"
	"net/http"
	"net/http/httputil"
	"net/url"
	"os"
	"path/filepath"
	"tailscale.com/tsnet"
	"time"
)

func bridge(target *url.URL, host, pairing, owner string, authorized func(*http.Request) bool) http.Handler {
	proxy := &httputil.ReverseProxy{Rewrite: func(p *httputil.ProxyRequest) { p.SetURL(target) }}
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Cache-Control", "no-store")
		w.Header().Set("Content-Security-Policy", "frame-ancestors 'none'")
		if r.Host != host || !authorized(r) || (r.Header.Get("Origin") != "" && r.Header.Get("Origin") != "http://"+host) {
			http.Error(w, "Private closet", 403)
			return
		}
		if r.URL.Path == "/login" {
			var req struct{ Key string }
			if r.Method != "POST" || r.Header.Get("X-Kinu") != "1" || json.NewDecoder(io.LimitReader(r.Body, 256)).Decode(&req) != nil || subtle.ConstantTimeCompare([]byte(req.Key), []byte(pairing)) != 1 {
				http.Error(w, "Scan the PC code again", 401)
				return
			}
			data, _ := json.Marshal(map[string]string{"key": owner})
			r.Body.Close()
			r.Body = io.NopCloser(bytes.NewReader(data))
			r.ContentLength = int64(len(data))
			r.Header.Set("Content-Type", "application/json")
		}
		proxy.ServeHTTP(w, r)
	})
}

func main() {
	dir, err := filepath.Abs(os.Args[1])
	if err != nil {
		log.Fatal(err)
	}
	owner := os.Getenv("OWNER_KEY")
	if len(owner) < 24 {
		log.Fatal("Missing local key")
	}
	os.Unsetenv("OWNER_KEY")
	srv := &tsnet.Server{Dir: filepath.Join(dir, "private-network"), Hostname: "kinu", UserLogf: log.Printf}
	defer srv.Close()
	st, err := srv.Up(context.Background())
	if err != nil {
		log.Fatal(err)
	}
	if st.Self == nil || st.Self.UserID == 0 {
		log.Fatal("Use a personal, untagged device")
	}
	client, err := srv.LocalClient()
	if err != nil {
		log.Fatal(err)
	}
	listener, err := srv.Listen("tcp", ":80")
	if err != nil {
		log.Fatal(err)
	}
	host := ""
	for _, ip := range st.TailscaleIPs {
		if ip.Is4() {
			host = ip.String()
		}
	}
	if host == "" {
		log.Fatal("Missing private IPv4 address")
	}
	key := make([]byte, 32)
	if _, err = rand.Read(key); err != nil {
		log.Fatal(err)
	}
	pairing := hex.EncodeToString(key)
	target, _ := url.Parse("http://127.0.0.1:8174")
	handler := bridge(target, host, pairing, owner, func(r *http.Request) bool {
		who, err := client.WhoIs(r.Context(), r.RemoteAddr)
		return err == nil && who.Node != nil && who.Node.User == st.Self.UserID && len(who.Node.Tags) == 0
	})
	if err = os.WriteFile(filepath.Join(dir, "phone-link"), []byte("http://"+host+"/#"+pairing), 0600); err != nil {
		log.Fatal(err)
	}
	web := &http.Server{Handler: handler, ReadHeaderTimeout: 10 * time.Second, IdleTimeout: 90 * time.Second}
	log.Fatal(web.Serve(listener))
}
