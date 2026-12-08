// PROJECT FLOW 3D — Three.js Interactive 3D Scenes

const THREE_SCENES = {
  cityMode: "standard",
  cityNodesMeshes: [],
  cityCamera: null,
  cityControls: null,
  signalPhase: "green",
  signalTimer: 10,
  signalMode: "adaptive",
  signalDensity: 75,
  reportsScene: null,

  initHeroCity() {
    const canvas = document.getElementById("hero-city-canvas");
    if (!canvas || !window.THREE) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040b1a, 0.028);

    const camera = new THREE.PerspectiveCamera(48, canvas.clientWidth / canvas.clientHeight, 0.1, 150);
    camera.position.set(18, 13, 20);

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.enableZoom = true;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 0.65;

    scene.add(new THREE.AmbientLight(0x60a5fa, 0.7));
    const dir = new THREE.DirectionalLight(0x00a8ff, 1.1);
    dir.position.set(15, 25, 10);
    scene.add(dir);

    // Road grid
    const grid = new THREE.GridHelper(44, 22, 0x00a8ff, 0x0f294a);
    scene.add(grid);

    // Futuristic Smart City Buildings
    const bMat1 = new THREE.MeshStandardMaterial({ color: 0x0f2547, metalness: 0.5, roughness: 0.3 });
    const bMat2 = new THREE.MeshStandardMaterial({ color: 0x0c345a, emissive: 0x003366, emissiveIntensity: 0.45 });
    for (let x = -16; x <= 16; x += 4) {
      for (let z = -16; z <= 16; z += 4) {
        if (Math.abs(x) <= 2 || Math.abs(z) <= 2) continue;
        const h = 1.5 + Math.random() * 6.5;
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(2.2, h, 2.2), Math.random() > 0.5 ? bMat1 : bMat2);
        mesh.position.set(x, h / 2, z);
        scene.add(mesh);
      }
    }

    // Moving glowing vehicles
    const cars = [];
    const carGeo = new THREE.BoxGeometry(0.9, 0.4, 0.5);
    for (let i = 0; i < 14; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? 0x00a8ff : 0x10b981 });
      const car = new THREE.Mesh(carGeo, mat);
      const axis = i % 2 === 0 ? "x" : "z";
      car.userData = { axis, speed: (0.06 + Math.random() * 0.06) * (i % 3 === 0 ? -1 : 1) };
      if (axis === "x") car.position.set((Math.random() - 0.5) * 32, 0.25, i % 4 === 0 ? 1 : -1);
      else {
        car.rotation.y = Math.PI / 2;
        car.position.set(i % 4 === 1 ? 1 : -1, 0.25, (Math.random() - 0.5) * 32);
      }
      scene.add(car);
      cars.push(car);
    }

    window.addEventListener("resize", () => {
      if (!canvas.clientWidth) return;
      camera.aspect = canvas.clientWidth / canvas.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
    });

    const animate = () => {
      requestAnimationFrame(animate);
      cars.forEach(c => {
        if (c.userData.axis === "x") {
          c.position.x += c.userData.speed;
          if (c.position.x > 18) c.position.x = -18;
          if (c.position.x < -18) c.position.x = 18;
        } else {
          c.position.z += c.userData.speed;
          if (c.position.z > 18) c.position.z = -18;
          if (c.position.z < -18) c.position.z = 18;
        }
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
  },

  initCityMap(onSelectNode) {
    const canvas = document.getElementById("city-map-canvas");
    if (!canvas || !window.THREE || this.cityCamera) return;

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030917);

    const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 120);
    camera.position.set(14, 15, 16);
    this.cityCamera = camera;

    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;
    this.cityControls = controls;

    scene.add(new THREE.AmbientLight(0x93c5fd, 0.8));
    const dir = new THREE.DirectionalLight(0xffffff, 0.9);
    dir.position.set(10, 20, 10);
    scene.add(dir);

    scene.add(new THREE.GridHelper(26, 26, 0x00a8ff, 0x0f2547));

    // Road crossbars
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    const roadH = new THREE.Mesh(new THREE.BoxGeometry(24, 0.08, 1.4), roadMat);
    const roadV = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 24), roadMat);
    scene.add(roadH, roadV);

    // Clickable Jabalpur 3D Nodes
    this.cityNodesMeshes = [];
    Object.entries(JABALPUR_NODES).forEach(([key, node]) => {
      const color = node.base >= 74 ? 0xef4444 : node.base >= 65 ? 0xf59e0b : 0x10b981;
      const geo = new THREE.CylinderGeometry(0.55, 0.55, 2.2, 16);
      const mat = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.45 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(node.x, 1.1, node.z);
      mesh.userData = { key, node, baseColor: color };
      scene.add(mesh);

      // Heatmap ring
      const ringGeo = new THREE.RingGeometry(0.8, 1.5, 24);
      const ringMat = new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide, transparent: true, opacity: 0.45 });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(node.x, 0.1, node.z);
      mesh.userData.ring = ring;
      scene.add(ring);

      this.cityNodesMeshes.push(mesh);
    });

    // Raycaster for clicking 3D nodes
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    canvas.addEventListener("click", e => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(this.cityNodesMeshes);
      if (hits.length > 0 && onSelectNode) {
        onSelectNode(hits[0].object.userData.key);
      }
    });

    const animate = () => {
      requestAnimationFrame(animate);
      this.cityNodesMeshes.forEach((m, i) => {
        m.position.y = 1.1 + Math.sin(Date.now() * 0.003 + i) * 0.15;
        if (m.userData.ring) {
          m.userData.ring.visible = this.cityMode === "heatmap" || this.cityMode === "hazards";
        }
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
  },

  initSignal3D() {
    const canvas = document.getElementById("signal-3d-canvas");
    if (!canvas || !window.THREE || canvas.dataset.init) return;
    canvas.dataset.init = "1";

    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x030917);
    const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
    camera.position.set(11, 11, 13);
    const controls = new THREE.OrbitControls(camera, canvas);
    controls.enableDamping = true;

    scene.add(new THREE.AmbientLight(0xffffff, 0.7));
    const dl = new THREE.DirectionalLight(0x38bdf8, 0.9);
    dl.position.set(8, 15, 8);
    scene.add(dl);

    // 4-Way Intersection Roads
    const roadMat = new THREE.MeshStandardMaterial({ color: 0x1e293b });
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(22, 0.1, 3.4), roadMat));
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 22), roadMat));

    // 3D Traffic Signal Pole & Bulbs
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2), new THREE.MeshStandardMaterial({ color: 0x64748b }));
    pole.position.set(2.4, 1.6, 2.4);
    scene.add(pole);

    const bulbR = new THREE.Mesh(new THREE.SphereGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0x331111 }));
    const bulbY = new THREE.Mesh(new THREE.SphereGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0x332200 }));
    const bulbG = new THREE.Mesh(new THREE.SphereGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0x10b981 }));
    bulbR.position.set(2.4, 3.1, 2.4);
    bulbY.position.set(2.4, 2.6, 2.4);
    bulbG.position.set(2.4, 2.1, 2.4);
    scene.add(bulbR, bulbY, bulbG);

    // 6 Animated 3D Cars
    const cars = [];
    for (let i = 0; i < 6; i++) {
      const car = new THREE.Mesh(
        new THREE.BoxGeometry(0.85, 0.45, 1.3),
        new THREE.MeshStandardMaterial({ color: i % 2 === 0 ? 0x00a8ff : 0x10b981 })
      );
      car.position.set(i % 2 === 0 ? 0.8 : -0.8, 0.3, -10 + i * 3.5);
      scene.add(car);
      cars.push(car);
    }

    setInterval(() => {
      this.signalTimer -= 1;
      if (this.signalTimer <= 0) {
        if (this.signalPhase === "green") {
          this.signalPhase = "yellow";
          this.signalTimer = 3;
        } else if (this.signalPhase === "yellow") {
          this.signalPhase = "red";
          this.signalTimer = this.signalMode === "adaptive" ? Math.max(5, Math.round(14 - this.signalDensity * 0.06)) : 10;
        } else {
          this.signalPhase = "green";
          this.signalTimer = this.signalMode === "adaptive" ? Math.round(8 + this.signalDensity * 0.08) : 10;
        }
      }
      bulbR.material.color.setHex(this.signalPhase === "red" ? 0xef4444 : 0x331111);
      bulbY.material.color.setHex(this.signalPhase === "yellow" ? 0xf59e0b : 0x332200);
      bulbG.material.color.setHex(this.signalPhase === "green" ? 0x10b981 : 0x0b3322);

      const hr = document.getElementById("hud-red");
      const hy = document.getElementById("hud-yellow");
      const hg = document.getElementById("hud-green");
      const hp = document.getElementById("hud-phase");
      const ht = document.getElementById("hud-timer");
      if (hr && hy && hg) {
        hr.classList.toggle("active", this.signalPhase === "red");
        hy.classList.toggle("active", this.signalPhase === "yellow");
        hg.classList.toggle("active", this.signalPhase === "green");
        hp.textContent = `North-South: ${this.signalPhase.toUpperCase()}`;
        ht.textContent = `${this.signalTimer}s remaining`;
      }
    }, 1000);

    const animate = () => {
      requestAnimationFrame(animate);
      const speed = this.signalPhase === "green" ? 0.09 : this.signalPhase === "yellow" ? 0.03 : 0;
      cars.forEach(car => {
        const nearStopLine = car.position.z > -2.8 && car.position.z < -1.2;
        if (!(this.signalPhase !== "green" && nearStopLine)) {
          car.position.z += speed || 0.05;
        }
        if (car.position.z > 11) car.position.z = -11;
      });
      controls.update();
      renderer.render(scene, camera);
    };
    animate();
  },

  renderReports3DBars(countsObj) {
    const canvas = document.getElementById("reports-3d-canvas");
    if (!canvas || !window.THREE) return;

    if (!this.reportsScene) {
      const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
      renderer.setSize(canvas.clientWidth, canvas.clientHeight);
      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0x030917);
      const camera = new THREE.PerspectiveCamera(45, canvas.clientWidth / canvas.clientHeight, 0.1, 100);
      camera.position.set(0, 6.5, 11);
      const controls = new THREE.OrbitControls(camera, canvas);
      controls.enableDamping = true;
      scene.add(new THREE.AmbientLight(0xffffff, 0.8));
      const dl = new THREE.DirectionalLight(0x00a8ff, 1);
      dl.position.set(5, 12, 8);
      scene.add(dl);
      scene.add(new THREE.GridHelper(12, 12, 0x00a8ff, 0x0f2547));

      const group = new THREE.Group();
      scene.add(group);
      this.reportsScene = { renderer, scene, camera, controls, group };

      const animate = () => {
        requestAnimationFrame(animate);
        controls.update();
        renderer.render(scene, camera);
      };
      animate();
    }

    const { group } = this.reportsScene;
    while (group.children.length) group.remove(group.children[0]);

    const entries = Object.entries(countsObj);
    const palette = [0x00a8ff, 0x10b981, 0xf59e0b, 0xef4444, 0x8b5cf6];
    entries.forEach(([, val], idx) => {
      const h = Math.max(0.6, val * 1.4);
      const bar = new THREE.Mesh(
        new THREE.BoxGeometry(1.1, h, 1.1),
        new THREE.MeshStandardMaterial({ color: palette[idx % palette.length], roughness: 0.3 })
      );
      bar.position.set((idx - (entries.length - 1) / 2) * 2.1, h / 2, 0);
      group.add(bar);
    });
  }
};
