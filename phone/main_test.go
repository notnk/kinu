package main

import (
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
)

func TestPairing(t *testing.T) {
	backend := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		data, _ := io.ReadAll(r.Body)
		if r.Host == "phone" || string(data) != "{\"key\":\"local-secret\"}" {
			t.Error("bad credentials")
		}
		w.WriteHeader(204)
	}))
	defer backend.Close()
	target, _ := url.Parse(backend.URL)
	for _, tc := range []struct {
		allowed   bool
		host, key string
		want      int
	}{
		{false, "phone", "pair", 403}, {true, "badhost", "pair", 403}, {true, "phone", "wrong", 401}, {true, "phone", "pair", 204},
	} {
		h := bridge(target, "phone", "pair", "local-secret", func(*http.Request) bool { return tc.allowed })
		r := httptest.NewRequest("POST", "http://"+tc.host+"/login", strings.NewReader(`{"key":"`+tc.key+`"}`))
		r.Header.Set("X-Kinu", "1")
		out := httptest.NewRecorder()
		h.ServeHTTP(out, r)
		if out.Code != tc.want {
			t.Errorf("want %d got %d", tc.want, out.Code)
		}
	}
}
