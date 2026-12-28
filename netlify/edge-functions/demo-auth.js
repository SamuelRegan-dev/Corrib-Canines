// Password-protects the demo pages using DEMO_USER and DEMO_PASS from Netlify.
export default (request) => {
    if (!/demo\d/i.test(decodeURIComponent(new URL(request.url).pathname))) return;

    const user = Netlify.env.get("DEMO_USER");
    const pass = Netlify.env.get("DEMO_PASS");
    if (user && pass && request.headers.get("authorization") === `Basic ${btoa(`${user}:${pass}`)}`) return;

    return new Response("Login required", {
        status: 401,
        headers: { "WWW-Authenticate": 'Basic realm="Demo"' },
    });
};

export const config = { path: "/*" };
