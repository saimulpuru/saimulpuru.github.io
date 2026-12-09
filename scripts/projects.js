(() => {
const projects = [
  {
    slug: "gesture-globe",
    number: "01",
    year: "2026",
    title: "Gesture-based Weather Explorer",
    shortTitle: "Gesture Globe",
    headline: "Weather around the world, held in your hands.",
    description:
      "A webcam-based interaction for exploring a 3D digital globe through hand gestures. One finger selects cities and locations to reveal weather information, while two-handed gestures zoom, rotate and reposition the globe.",
    tags: ["Computer vision", "Gesture interaction", "3D interface", "Weather data"],
    image: "assets/images/gesture-globe.webp",
    imageAlt: "Gesture-controlled digital weather globe with webcam hand tracking",
    youtubeId: "VmHck4JSSLo",
    links: [
      { label: "Source code", url: "https://github.com/saimulpuru/GestureGlobe", kind: "github" }
    ]
  },
  {
    slug: "touch-sensitive-interfaces",
    number: "02",
    year: "2026",
    title: "Touch Sensitive Interfaces",
    shortTitle: "Touch Wall",
    headline: "When the wall becomes the interface.",
    description:
      "An exploration of touch-sensitive surfaces made with conductive paint. Painted sensors turn an ordinary wall into a responsive physical interface that can trigger sound, light, media or other digital events.",
    tags: ["Conductive paint", "Touch sensing", "Physical computing", "Interaction design"],
    image: "assets/images/touch-wall.webp",
    imageAlt: "Interactive wall made with conductive paint and touch-sensitive illustrations",
    youtubeId: "XJgg9a7FIFc",
    links: [
      { label: "Second video", url: "https://youtu.be/RFVLmGZYkp4", kind: "video" }
    ]
  },
  {
    slug: "projection-mapping",
    number: "03",
    year: "2025",
    title: "Projection Mapping",
    shortTitle: "Projection Mapping",
    headline: "Projection mapping from first principles.",
    description:
      "A custom projection-mapping system for three-dimensional surfaces, built in Python using foundational geometry and mathematics rather than an off-the-shelf mapping package.",
    tags: ["Python", "Creative coding", "Projection mapping", "Spatial media"],
    image: "assets/images/projection-mapping.webp",
    imageAlt: "Colourful projection mapping aligned across a three-dimensional industrial model",
    youtubeId: "zkW0JhWrU2U",
    links: [
      { label: "Second video", url: "https://youtu.be/mWBlx_9MR0M", kind: "video" },
      { label: "Source code", url: "https://github.com/saimulpuru/projectionMappingPython", kind: "github" }
    ]
  },
  {
    slug: "red-thread",
    number: "04",
    year: "2022",
    title: "The Red Thread",
    shortTitle: "The Red Thread",
    headline: "A factory echoed across continents.",
    description:
      "As technical specialist for artist Kerry Guinan's The Red Thread, I integrated IoT sensors with sewing machines in India. Live factory data was transmitted to sewing machines in an Irish gallery, where the machines wirelessly mimicked the rhythms of textile production in real time.",
    tags: ["Internet of Things", "Real-time data", "Telepresence", "Art and labour"],
    image: "assets/images/red-thread.webp",
    imageAlt: "ESP32 and sensor electronics developed for The Red Thread installation",
    youtubeId: "_Mb1P8eRvg8",
    links: [
      { label: "Project archive", url: "https://kerryguinan.art/The-Red-Thread", kind: "article" },
      { label: "Press article", url: "https://www.siliconrepublic.com/innovation/the-red-thread-dublin-sewing-machines-india-laser-sensors", kind: "article" },
      { label: "Second video", url: "https://youtu.be/qXtj9vmKnLo", kind: "video" }
    ]
  },
  {
    slug: "mixed-reality",
    number: "05",
    year: "2018",
    title: "Mixed Reality",
    shortTitle: "Mixed Reality",
    headline: "Taking mixed reality into public space.",
    description:
      "A series of VR workshops held in public spaces across Bangalore to build awareness and understanding of mixed reality. The programme was delivered under an Adobe corporate social responsibility grant.",
    tags: ["Virtual reality", "Public workshops", "Mixed reality", "Adobe CSR"],
    image: "assets/images/mixed-reality.webp",
    imageAlt: "Public mixed-reality workshop poster featuring VR and phone-based holograms",
    youtubeId: "qD9VUmpgtAs",
    links: [
      { label: "Press article", url: "https://www.thehindu.com/sci-tech/technology/how-vr-and-machine-learning-may-influence-the-artworks-of-our-generation/article22731436.ece", kind: "article" }
    ]
  },
  {
    slug: "think-tank",
    number: "06",
    year: "2017",
    title: "Think Tank",
    shortTitle: "Think Tank",
    headline: "Thought becomes environment.",
    description:
      "Think Tank is an art installation in which EEG brainwave signals wirelessly alter the surrounding physical environment. The work was presented in Goa at the Serendipity Arts Festival.",
    tags: ["EEG", "Wireless control", "Interactive art", "Serendipity Arts Festival"],
    image: "assets/images/think-tank.webp",
    imageAlt: "Think Tank EEG art installation at the Serendipity Arts Festival",
    youtubeId: "NaL8NwpQg4g",
    links: [
      { label: "Press article", url: "https://indianexpress.com/article/lifestyle/art-and-culture/the-art-of-science-4457830/", kind: "article" }
    ]
  }
];

const contact = {
  email: "saimulpuru@gmail.com",
  phoneDisplay: "+91 73380 21679",
  phoneHref: "+917338021679",
  address: "Dunga, Dehradun, Uttarakhand 248007",
  linkedin: "https://www.linkedin.com/in/saimulpuru/",
  archive: "https://saimulpuru.portfoliobox.net/artworks",
  cv: "assets/docs/Sai_Krishna_Mulpuru_CV_2026.pdf"
};

const homeNarration =
  "Welcome to Sai's portfolio, imagined as a journey through time and space, and through different modalities of interaction. Scroll or swipe, facial camera gestures, and voice commands are available in this version. The camera mode responds to a blink, raised eyebrows, or a smile. The voice mode responds to next, back, or home. Experimental EEG, motion sensor, and connected-device inputs are planned for the interaction lab. Choose a mode to enter the portal.";

window.PORTFOLIO_DATA = { projects, contact, homeNarration };
})();
