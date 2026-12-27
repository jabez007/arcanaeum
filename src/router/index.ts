import { createRouter, createWebHashHistory } from "vue-router";
import { blogRoutes } from "@/blog/router/blog-routes";
import { getAllPosts } from "@/blog/utils/blog-loader";
import HomeView from "@/views/HomeView.vue";

const router = createRouter({
  history: createWebHashHistory(), // createWebHistory(import.meta.env.BASE_URL)
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.hash === "#tools") return { el: "#tools" };
    // Only the hero selector switches in place. Shelf and Spellbook links still scroll to it.
    if (to !== from && from.name === "home" && to.name === "home" && history.state?.switchPlate) {
      return false;
    }
    if (to.path !== from.path || to.name === "home") return { top: 0 };
  },
  routes: [
    {
      path: "/",
      name: "home",
      component: HomeView,
    },
    {
      path: "/about",
      name: "about",
      meta: { title: "About" },
      // route level code-splitting
      // this generates a separate chunk (About.[hash].js) for this route
      // which is lazy-loaded when the route is visited.
      component: () => import("../views/AboutView.vue"),
    },
    {
      path: "/cryptotron",
      name: "cryptotron",
      meta: { embedded: true, title: "CryptoTron" },
      component: () => import("../views/CryptoTronApp.vue"),
      children: [],
    },
    {
      path: "/heur-aegis-dex",
      name: "heur-aegis-dex",
      meta: { embedded: true, title: "Heur Aegis DEX" },
      component: () => import("../views/HeurAegisDexApp.vue"),
    },
    {
      path: "/conungeon",
      name: "conungeon",
      meta: { title: "The Conungeon" },
      component: () => import("../views/ConungeonView.vue"),
    },
    {
      path: "/conungeon/channels",
      name: "seven-channels",
      meta: { title: "Seven Channels" },
      component: () => import("../views/SevenChannelsView.vue"),
    },
    {
      path: "/conungeon/stones",
      name: "fifteen-stones",
      meta: { title: "Fifteen Stones" },
      component: () => import("../views/FifteenStonesView.vue"),
    },
    {
      // The false watchword leads here, and so does the pardon.
      path: "/conungeon/familiar",
      name: "familiar",
      meta: { title: "The Familiar's Cell" },
      component: () => import("../views/FamiliarView.vue"),
    },
    {
      // Nothing links here until a visitor says a watchword in the Spellbook.
      path: "/conungeon/pardon",
      name: "pardon",
      meta: { title: "A pardon" },
      component: () => import("../views/PardonView.vue"),
    },
    ...blogRoutes,
  ],
});

router.afterEach((to, _, failure) => {
  if (failure) return;
  let title = to.meta.title;
  if (to.name === "BlogPost") {
    title =
      getAllPosts().find((post) => post.slug === to.params.slug)?.frontmatter.title ??
      "Note unavailable";
  }
  if (to.name === "BlogList" && to.query.tags) title = "#" + to.query.tags + " | Field notes";
  document.title = title ? title + " | Archons' Arcanaeum" : "Archons' Arcanaeum";
});

export default router;
