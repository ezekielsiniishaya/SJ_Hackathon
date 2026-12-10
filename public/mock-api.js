// Static demo layer: serves sample data for the app's API calls so the
// real pages work without a backend. State persists in localStorage.
(function () {
  const KEY = "sj_demo_state_v1";
  const day = 86400000;
  const now = Date.now();

  const ME = {
    _id: "u-me",
    username: "ezekiel",
    name: "Ezekiel Sini Ishaya",
    email: "ezekielsiniishaya@gmail.com",
    bio: "Mechatronics engineering student. Building things for the web and for machines.",
    followersCount: 24,
    followingCount: 31,
  };

  function seed() {
    return {
      posts: [
        {
          _id: "p1",
          title: "Building a sensor rig for football training",
          content:
            "Two shank-mounted IMU pods, an nRF52840 board each, logging to microSD. The goal: detect sprints, cuts, jumps and kicks from raw acceleration. Hardware is cheap; the hard part is the labels.",
          author: { _id: "u-amina", username: "amina" },
          likes: ["u-tunde", "u-me"],
          comments: [
            { _id: "c1", content: "The two-pod idea is smart. Are you syncing the pods by timestamp?", author: { _id: "u-tunde", username: "tunde" } },
          ],
          createdAt: now - 1.2 * day,
        },
        {
          _id: "p2",
          title: "Fintech is mostly about correctness",
          content:
            "Money is a double-entry problem, not a CRUD problem. Every balance should be derivable from ledger entries, and every provider webhook should be assumed replayable.",
          author: { _id: "u-me", username: "ezekiel" },
          likes: ["u-amina"],
          comments: [
            { _id: "c2", content: "Learned this the hard way too. Idempotency keys everywhere.", author: { _id: "u-amina", username: "amina" } },
            { _id: "c3", content: "Book recommendation: Designing Data-Intensive Applications.", author: { _id: "u-tunde", username: "tunde" } },
          ],
          createdAt: now - 3 * day,
        },
        {
          _id: "p3",
          title: "Hackathon weekend: ConnectSphere",
          content:
            "Our social platform for the Social Justice Hackathon: auth, posts, comments, notifications. Built the whole thing in a weekend with Express and MongoDB.",
          author: { _id: "u-me", username: "ezekiel" },
          likes: [],
          comments: [],
          createdAt: now - 6 * day,
        },
      ],
      notifications: [
        { _id: "n1", message: "New comment on your post", read: false, createdAt: now - 0.3 * day, relatedUser: { username: "amina" }, post: { title: "Fintech is mostly about correctness" } },
        { _id: "n2", message: "New like on your post", read: false, createdAt: now - 0.8 * day, relatedUser: { username: "tunde" }, post: { title: "Hackathon weekend: ConnectSphere" } },
        { _id: "n3", message: "Welcome to the demo", read: true, createdAt: now - 2 * day, relatedUser: null, post: null },
      ],
    };
  }

  let state;
  try { state = JSON.parse(localStorage.getItem(KEY)); } catch (e) { state = null; }
  if (!state) state = seed();
  const save = () => localStorage.setItem(KEY, JSON.stringify(state));

  const postCount = () => state.posts.filter((p) => p.author.username === ME.username).length;

  function json(data, status) {
    return Promise.resolve(
      new Response(JSON.stringify(data), {
        status: status || 200,
        headers: { "Content-Type": "application/json" },
      })
    );
  }

  const realFetch = window.fetch.bind(window);

  window.fetch = function (input, init) {
    const url = typeof input === "string" ? input : input.url;
    const method = ((init && init.method) || "GET").toUpperCase();
    const path = url.replace(/^https?:\/\/[^/]+/, "");
    const body = init && init.body ? init.body : null;
    const parse = () => { try { return JSON.parse(body); } catch (e) { return {}; } };

    // Auth
    if (path === "/auth/login" && method === "POST") {
      return json({ token: "demo-token", user: { ...ME, postCount: postCount() } });
    }
    if (path === "/auth/register" && method === "POST") {
      return json({ message: "Registration successful (demo) - use the login page." });
    }
    if (path === "/api/logout" && method === "POST") {
      return json({ message: "Logged out (demo)" });
    }

    // Profile
    if (path === "/api/profile" || path === "/api/userProfile") {
      return json({ ...ME, postCount: postCount() });
    }

    // Feed
    const feed = path.match(/^\/api\/posts\/feed\//);
    if (feed && method === "GET") return json(state.posts);

    // Posts by user
    const byUser = path.match(/^\/api\/posts\/([^/]+)\/?$/);
    if (byUser && method === "GET") {
      return json(state.posts.filter((p) => p.author._id === byUser[1]));
    }

    // Create post
    if (path === "/api/posts" && method === "POST") {
      const b = parse();
      const post = { _id: "p" + Date.now(), title: b.title, content: b.content, author: { _id: ME._id, username: ME.username }, likes: [], comments: [], createdAt: Date.now() };
      state.posts.unshift(post);
      save();
      return json(post);
    }

    // Like
    const like = path.match(/^\/api\/posts\/([^/]+)\/like$/);
    if (like && method === "PUT") {
      const post = state.posts.find((p) => p._id === like[1]);
      if (!post) return json({ message: "Post not found" }, 404);
      const i = post.likes.indexOf(ME._id);
      if (i >= 0) post.likes.splice(i, 1); else post.likes.push(ME._id);
      save();
      return json(post);
    }

    // Comments
    if (path === "/api/comment/" && method === "POST") {
      const b = parse();
      const post = state.posts.find((p) => p._id === b.postId);
      const comment = { _id: "c" + Date.now(), content: b.content, author: { _id: ME._id, username: ME.username } };
      if (post) { post.comments.push(comment); save(); }
      return json(comment);
    }
    const comments = path.match(/^\/api\/comment\/posts\/([^/]+)\/comments$/);
    if (comments && method === "GET") {
      const post = state.posts.find((p) => p._id === comments[1]);
      return json(post ? post.comments : []);
    }

    // Notifications
    if (path === "/api/notifications" && method === "GET") return json(state.notifications);
    if (path === "/api/notifications/read" && method === "POST") {
      state.notifications.forEach((n) => { n.read = true; });
      save();
      return json({ message: "Notifications marked as read" });
    }

    // Anything else goes to the network (external assets are not fetched).
    return realFetch(input, init);
  };

  // Keep the demo navigable: pages expect a logged-in session.
  if (!localStorage.getItem("authToken")) localStorage.setItem("authToken", "demo-token");
  if (!localStorage.getItem("userId")) localStorage.setItem("userId", ME._id);

  // Visible demo banner.
  document.addEventListener("DOMContentLoaded", function () {
    const bar = document.createElement("div");
    bar.textContent = "Static demo · sample data, no server connected · " + "full app: github.com/ezekielsiniishaya/SJ_Hackathon";
    bar.style.cssText =
      "position:fixed;left:0;right:0;bottom:0;z-index:9999;padding:8px 12px;text-align:center;" +
      "font:12px/1.4 ui-monospace,Menlo,Consolas,monospace;background:#10100f;color:#f5f3ee;";
    document.body.appendChild(bar);
  });
})();
