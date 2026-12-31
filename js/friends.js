const essay = `I used to make anime music videos, Minecraft videos, and Call of Duty videos (circa 2011). I love creating stuff! I can be walking anywhere and think, "Wow, this would be a great place to shoot a video," or "This reminds me of a song I listened to." My problem is that I always have ideas in my head, but I never make them happen. I've made videos here and there of friends and family, but I've always wanted to make stuff more often.

One of those ideas was the song "FRIENDS" by Laundry Day. It's been on my mind since 2020, when I heard it in the Season 3 finale of On My Block. We were in the middle of COVID, and that song made me think back on my friends from elementary and high school. I've pictured using it for years. I finally had footage after going to Glen Arbor, Michigan, with a group of awesome friends from my grad school program at the University of Michigan. I came in with one goal: capture everything till my battery dies. Everyone was all in on it too, and I learned you can take photos and still be in the moment. And honestly, no one regrets taking photos and videos of an absolutely fun experience!

I think the hardest part of making any video is everything before the edit. I came home with about 1,600 files. That's usually where my ideas stall, because I have to go through every clip, and I usually get bored, give up, and move on to something else. This time, since I've gotten pretty good with Grok Bot, I used it to copy, sort, and rough-cut the footage from my notes. That gave me time for the part I actually care about: picking the moments, setting the pace, and making people feel something. It took several versions to get the vibes right. What worked for me was asking the AI to explain back what I wanted in its own words, or show me a few versions, until I trusted what it would make.

Now that the "manual labor" of editing can mostly be done with AI, I can focus on the whole video and what I want people to feel. This is our last year in the program. I wanted the video to feel sentimental, not sad. I wanted the kind of feeling where you watch it later and think, "I remember that trip. Those were good times with great people!" Even if you weren't on the trip, I hope you can still feel how fun it was.

I love making things, and I love that feeling of being excited to share something with the world. That's how I know I really enjoy creating. For years, a lot of my ideas never got made. With the tools we have nowadays, I can finally stop making excuses, turn rough ideas into something real, and keep refining them until I'm excited to share them with people. I've rewired how I think: I'd rather have something imperfect than something that never gets made.`;

const title = "FRIENDS Fall Break";
const fragment = "#friends-fall-break";

function createStory() {
  const view = document.createElement("main");
  view.className = "friends-story";
  view.setAttribute("aria-labelledby", "friends-title");
  view.innerHTML = `
    <header class="story-bar">
      <a class="pill" href="#work"><span aria-hidden="true">←</span> Back to Selected Work</a>
      <span class="tag">Stories</span>
    </header>
    <article class="story-content">
      <h1 id="friends-title">${title}</h1>
      <figure>
        <video controls preload="none" playsinline poster="assets/video/friends/friends-fall-break-poster.webp"
               aria-label="FRIENDS Fall Break video, 94 seconds">
          <source src="assets/video/friends/friends-fall-break-720p.mp4" type="video/mp4">
        </video>
        <figcaption>94 seconds · Music: FRIENDS by Laundry Day · Posted on Instagram, Nov 30, 2026</figcaption>
      </figure>
      <div class="story-column">
        <div class="essay"></div>
      </div>
    </article>`;

  const copy = view.querySelector(".essay");
  for (const text of essay.split("\n\n")) {
    const paragraph = document.createElement("p");
    paragraph.textContent = text;
    copy.append(paragraph);
  }
  return view;
}

export function prepareStory(button) {
  const homeTitle = document.title;
  let page;
  let homeScroll;

  function leave() {
    if (history.state?.friends) {
      history.back();
    } else {
      history.replaceState(null, "", "#work");
      syncPage();
    }
  }

  function onEscape(event) {
    if (event.key === "Escape" && !document.fullscreenElement) leave();
  }

  function syncPage() {
    if (location.hash === fragment && !page) {
      homeScroll = window.scrollY;
      page = createStory();
      document.body.append(page);
      document.body.classList.add("friends-open");
      document.title = title;
      const back = page.querySelector("a");
      back.addEventListener("click", event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        leave();
      });
      window.addEventListener("keydown", onEscape);
      window.scrollTo({ top: 0, behavior: "instant" });
      back.focus({ preventScroll: true });
    } else if (location.hash !== fragment && page) {
      window.removeEventListener("keydown", onEscape);
      page.querySelector("video").pause();
      page.remove();
      page = null;
      document.body.classList.remove("friends-open");
      document.title = homeTitle;
      window.scrollTo({ top: homeScroll, behavior: "instant" });
      button.scrollIntoView({ block: "nearest", behavior: "instant" });
      button.focus({ preventScroll: true });
    }
  }

  window.addEventListener("popstate", syncPage);
  window.addEventListener("hashchange", syncPage);
  syncPage();
  return () => {
    history.pushState({ friends: true }, "", fragment);
    syncPage();
  };
}
