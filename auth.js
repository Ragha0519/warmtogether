const domain = "https://ap-southeast-2evqmrk53m.auth.ap-southeast-2.amazoncognito.com";

const clientId = "3l2sgnorpn3qvlslmpfcdefkad";

const redirectUri = window.location.hostname === "localhost"
    ? "http://localhost:5500/"
    : "https://ragha0519.github.io/warmtogether/";

function base64url(bytes) {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "");
}

async function authenticate(signUp = false) {
    const verifier = base64url(
        crypto.getRandomValues(new Uint8Array(32))
    );

    const state = base64url(
        crypto.getRandomValues(new Uint8Array(32))
    );

    const hash = await crypto.subtle.digest(
        "SHA-256",
        new TextEncoder().encode(verifier)
    );

    const challenge = base64url(new Uint8Array(hash));

    sessionStorage.setItem("verifier", verifier);
    sessionStorage.setItem("state", state);

    const params = new URLSearchParams({
        client_id: clientId,
        response_type: "code",
        scope: "openid email",
        redirect_uri: redirectUri,
        code_challenge_method: "S256",
        code_challenge: challenge,
        state: state
    });

    const page = signUp ? "/signup" : "/oauth2/authorize";

    window.location.href = domain + page + "?" + params;
}

function signIn() {
    return authenticate(false);
}

function signUp() {
    return authenticate(true);
}

async function handleCallback() {
    const params = new URLSearchParams(window.location.search);
    const code = params.get("code");

    if (!code) return;

    const verifier = sessionStorage.getItem("verifier");
    const state = sessionStorage.getItem("state");

    history.replaceState({}, "", redirectUri);

    if (!verifier || !state || params.get("state") !== state) {
        alert("Please sign in again.");
        return;
    }

    sessionStorage.removeItem("verifier");
    sessionStorage.removeItem("state");

    try {
        const response = await fetch(domain + "/oauth2/token", {
            method: "POST",
            headers: {
                "Content-Type": "application/x-www-form-urlencoded"
            },
            body: new URLSearchParams({
                grant_type: "authorization_code",
                client_id: clientId,
                code: code,
                redirect_uri: redirectUri,
                code_verifier: verifier
            })
        });

        if (!response.ok) {
            throw new Error("Token exchange failed");
        }

        const tokens = await response.json();

        sessionStorage.setItem(
            "access_token",
            tokens.access_token
        );

        window.location.replace(redirectUri + "dashboard.html");

    } catch (error) {
        alert("Sign-in failed. Please try again.");
    }
}

function signOut() {
    sessionStorage.clear();

    const logoutUri = window.location.hostname === "localhost"
        ? redirectUri
        : redirectUri + "logout.html";

    window.location.href = domain + "/logout?" +
        new URLSearchParams({
            client_id: clientId,
            logout_uri: logoutUri
        });
}

handleCallback();
