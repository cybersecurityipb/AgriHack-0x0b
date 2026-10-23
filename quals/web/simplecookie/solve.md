# Solving simplecookie

The server trusts the `admin` cookie. It sets `admin=isFalse`, but the admin check only compares the value sent by the browser.

1. Open the challenge.
2. Open DevTools, Application/Storage, Cookies.
3. Change `admin` from `isFalse` to `isTrue`.
4. Reload the page.

The flag is rendered in the page.

Flag: `agrihack{h3k3r_kuk1_b4n93t_l0h}`
