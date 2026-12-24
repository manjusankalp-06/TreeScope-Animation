
import * as THREE from
'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

import { OrbitControls } from
'https://cdn.jsdelivr.net/npm/three@0.160.0/examples/jsm/controls/OrbitControls.js';

const RED = 0;
const BLACK = 1;

class Node {
    constructor(value) {
        this.value = value;
        this.color = RED;
        this.left = null;
        this.right = null;
        this.parent = null;
    }
}

class RedBlackTree {
    constructor() {
        this.NIL = new Node(null);
        this.NIL.color = BLACK;
        this.NIL.left = this.NIL;
        this.NIL.right = this.NIL;
        this.NIL.parent = this.NIL;
        this.root = this.NIL;
    }

    leftRotate(x) {
        let y = x.right;
        x.right = y.left;

        if (y.left !== this.NIL)
            y.left.parent = x;

        y.parent = x.parent;

        if (x.parent === this.NIL)
            this.root = y;
        else if (x === x.parent.left)
            x.parent.left = y;
        else
            x.parent.right = y;

        y.left = x;
        x.parent = y;
    }

    rightRotate(y) {
        let x = y.left;
        y.left = x.right;

        if (x.right !== this.NIL)
            x.right.parent = y;

        x.parent = y.parent;

        if (y.parent === this.NIL)
            this.root = x;
        else if (y === y.parent.right)
            y.parent.right = x;
        else
            y.parent.left = x;

        x.right = y;
        y.parent = x;
    }

    insert(value) {
        let z = new Node(value);
        z.left = this.NIL;
        z.right = this.NIL;

        let y = this.NIL;
        let x = this.root;

        while (x !== this.NIL) {
            y = x;
            if (value === x.value) return false;
            x = value < x.value ? x.left : x.right;
        }

        z.parent = y;

        if (y === this.NIL)
            this.root = z;
        else if (value < y.value)
            y.left = z;
        else
            y.right = z;

        this.insertFix(z);
        return true;
    }

    insertFix(z) {
        while (z.parent.color === RED) {
            if (z.parent === z.parent.parent.left) {
                let y = z.parent.parent.right;

                if (y.color === RED) {
                    z.parent.color = BLACK;
                    y.color = BLACK;
                    z.parent.parent.color = RED;
                    z = z.parent.parent;
                } else {
                    if (z === z.parent.right) {
                        z = z.parent;
                        this.leftRotate(z);
                    }

                    z.parent.color = BLACK;
                    z.parent.parent.color = RED;
                    this.rightRotate(z.parent.parent);
                }
            } else {
                let y = z.parent.parent.left;

                if (y.color === RED) {
                    z.parent.color = BLACK;
                    y.color = BLACK;
                    z.parent.parent.color = RED;
                    z = z.parent.parent;
                } else {
                    if (z === z.parent.left) {
                        z = z.parent;
                        this.rightRotate(z);
                    }

                    z.parent.color = BLACK;
                    z.parent.parent.color = RED;
                    this.leftRotate(z.parent.parent);
                }
            }
        }

        this.root.color = BLACK;
    }

    minimum(x) {
        while (x.left !== this.NIL) x = x.left;
        return x;
    }

    transplant(u, v) {
        if (u.parent === this.NIL)
            this.root = v;
        else if (u === u.parent.left)
            u.parent.left = v;
        else
            u.parent.right = v;

        v.parent = u.parent;
    }

    delete(value) {
        let z = this.root;

        while (z !== this.NIL && z.value !== value)
            z = value < z.value ? z.left : z.right;

        if (z === this.NIL) return false;

        let y = z;
        let oldColor = y.color;
        let x;

        if (z.left === this.NIL) {
            x = z.right;
            this.transplant(z, z.right);
        } else if (z.right === this.NIL) {
            x = z.left;
            this.transplant(z, z.left);
        } else {
            y = this.minimum(z.right);
            oldColor = y.color;
            x = y.right;

            if (y.parent === z) {
                x.parent = y;
            } else {
                this.transplant(y, y.right);
                y.right = z.right;
                y.right.parent = y;
            }

            this.transplant(z, y);
            y.left = z.left;
            y.left.parent = y;
            y.color = z.color;
        }

        if (oldColor === BLACK)
            this.deleteFix(x);

        return true;
    }

    deleteFix(x) {
        while (x !== this.root && x.color === BLACK) {
            if (x === x.parent.left) {
                let w = x.parent.right;

                if (w.color === RED) {
                    w.color = BLACK;
                    x.parent.color = RED;
                    this.leftRotate(x.parent);
                    w = x.parent.right;
                }

                if (w.left.color === BLACK &&
                    w.right.color === BLACK) {
                    w.color = RED;
                    x = x.parent;
                } else {
                    if (w.right.color === BLACK) {
                        w.left.color = BLACK;
                        w.color = RED;
                        this.rightRotate(w);
                        w = x.parent.right;
                    }

                    w.color = x.parent.color;
                    x.parent.color = BLACK;
                    w.right.color = BLACK;
                    this.leftRotate(x.parent);
                    x = this.root;
                }
            } else {
                let w = x.parent.left;

                if (w.color === RED) {
                    w.color = BLACK;
                    x.parent.color = RED;
                    this.rightRotate(x.parent);
                    w = x.parent.left;
                }

                if (w.right.color === BLACK &&
                    w.left.color === BLACK) {
                    w.color = RED;
                    x = x.parent;
                } else {
                    if (w.left.color === BLACK) {
                        w.right.color = BLACK;
                        w.color = RED;
                        this.leftRotate(w);
                        w = x.parent.left;
                    }

                    w.color = x.parent.color;
                    x.parent.color = BLACK;
                    w.left.color = BLACK;
                    this.rightRotate(x.parent);
                    x = this.root;
                }
            }
        }

        x.color = BLACK;
    }
}

const rb = new RedBlackTree();

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x101827);

const camera = new THREE.PerspectiveCamera(
    45, 1, 0.1, 1000
);
camera.position.set(0, 5, 16);

const renderer = new THREE.WebGLRenderer({
    antialias: true
});

const container = document.getElementById("tree");
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;

scene.add(new THREE.AmbientLight(0xffffff, 1.5));

const light = new THREE.DirectionalLight(0xffffff, 2);
light.position.set(5, 10, 8);
scene.add(light);

const group = new THREE.Group();
scene.add(group);

function drawTree() {
    group.clear();

    if (rb.root === rb.NIL) return;

    const positions = new Map();

    function layout(node, depth, left, right) {
        if (node === rb.NIL) return;

        let x = (left + right) / 2;
        let y = -depth * 2;

        positions.set(node, new THREE.Vector3(x, y, 0));

        layout(node.left, depth + 1, left, x);
        layout(node.right, depth + 1, x, right);
    }

    layout(rb.root, 0, -8, 8);

    for (const [node, pos] of positions) {
        for (const child of [node.left, node.right]) {
            if (child !== rb.NIL) {
                let lineGeo = new THREE.BufferGeometry()
                    .setFromPoints([pos, positions.get(child)]);

                group.add(new THREE.Line(
                    lineGeo,
                    new THREE.LineBasicMaterial({ color: 0xffffff })
                ));
            }
        }

        let mesh = new THREE.Mesh(
            new THREE.SphereGeometry(0.45, 32, 32),
            new THREE.MeshStandardMaterial({
                color: node.color === RED ? 0xff3030 : 0x202938
            })
        );

        mesh.position.copy(pos);
        group.add(mesh);

        let c = document.createElement("canvas");
        c.width = 256;
        c.height = 128;

        let ctx = c.getContext("2d");
        ctx.fillStyle = "white";
        ctx.font = "bold 70px Arial";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(node.value, 128, 64);

        let texture = new THREE.CanvasTexture(c);
        let sprite = new THREE.Sprite(
            new THREE.SpriteMaterial({ map: texture })
        );

        sprite.position.set(pos.x, pos.y + 0.6, pos.z);
        sprite.scale.set(1, 0.5, 1);
        group.add(sprite);
    }
}

function getValue() {
    const raw = document.getElementById("value").value;
    if (raw.trim() === "") return null;

    const value = Number(raw);
    return Number.isSafeInteger(value) ? value : null;
}

window.insertNode = function() {
    let value = getValue();

    if (value === null) {
        alert("Enter a valid integer");
        return;
    }

    if (!rb.insert(value)) {
        alert("Duplicate value!");
        return;
    }

    document.getElementById("status").textContent =
        "Inserted " + value + " successfully.";

    drawTree();
};

window.deleteNode = function() {
    let value = getValue();

    if (value === null) {
        alert("Enter a valid integer");
        return;
    }

    if (!rb.delete(value)) {
        alert("Value not found!");
        return;
    }

    document.getElementById("status").textContent =
        "Deleted " + value + " successfully.";

    drawTree();
};

window.resetTree = function() {
    rb.root = rb.NIL;
    document.getElementById("status").textContent = "Tree reset.";
    drawTree();
};

window.loadExample = function() {
    rb.root = rb.NIL;
    [50, 30, 70, 20, 40, 60, 80].forEach(v => rb.insert(v));
    document.getElementById("status").textContent =
        "Example tree loaded.";
    drawTree();
};

function resize() {
    const w = container.clientWidth;
    const h = container.clientHeight;

    renderer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
}

window.addEventListener("resize", resize);
resize();

function animate() {
    requestAnimationFrame(animate);
    controls.update();
    renderer.render(scene, camera);
}

animate();
