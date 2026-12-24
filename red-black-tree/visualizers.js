
// ==========================================
// DATA STRUCTURES VISUALIZER
// Interval Tree, Segment Tree, Union-Find
// ==========================================

function showTab(id, button) {
    document.querySelectorAll(".panel").forEach(p =>
        p.classList.remove("active")
    );

    document.querySelectorAll(".tabs button").forEach(b =>
        b.classList.remove("active")
    );

    document.getElementById(id).classList.add("active");
    button.classList.add("active");
}

// ==========================================
// COMMON SVG FUNCTIONS
// ==========================================

function svgElement(tag, attrs = {}) {
    const el = document.createElementNS(
        "http://www.w3.org/2000/svg", tag
    );

    Object.entries(attrs).forEach(([key, value]) =>
        el.setAttribute(key, value)
    );

    return el;
}

function drawCircle(svg, x, y, label, color, radius = 25) {
    const circle = svgElement("circle", {
        cx: x,
        cy: y,
        r: radius,
        fill: color,
        stroke: "#ffffff",
        "stroke-width": 2
    });

    svg.appendChild(circle);

    const text = svgElement("text", {
        x, y,
        class: "node-label"
    });

    text.textContent = label;
    svg.appendChild(text);
}

function drawLine(svg, a, b) {
    svg.appendChild(svgElement("line", {
        x1: a.x,
        y1: a.y,
        x2: b.x,
        y2: b.y,
        class: "edge"
    }));
}

// ==========================================
// 1. INTERVAL TREE
// ==========================================

class IntervalNode {
    constructor(low, high) {
        this.low = low;
        this.high = high;
        this.max = high;
        this.left = null;
        this.right = null;
    }
}

let intervalRoot = null;

function insertIntervalNode(root, low, high) {
    if (!root) return new IntervalNode(low, high);

    if (low < root.low)
        root.left = insertIntervalNode(root.left, low, high);
    else
        root.right = insertIntervalNode(root.right, low, high);

    root.max = Math.max(
        root.high,
        root.left ? root.left.max : -Infinity,
        root.right ? root.right.max : -Infinity
    );

    return root;
}

function findOverlaps(root, low, high, results = []) {
    if (!root) return results;

    if (root.low <= high && root.high >= low) {
        results.push(`[${root.low}, ${root.high}]`);
    }

    if (root.left && root.left.max >= low)
        findOverlaps(root.left, low, high, results);

    if (root.right && root.low <= high)
        findOverlaps(root.right, low, high, results);

    return results;
}

function drawIntervalTree() {
    const svg = document.getElementById("intervalSVG");
    svg.innerHTML = "";

    if (!intervalRoot) return;

    const nodes = [];
    let index = 0;
    let maxDepth = 0;

    function layout(node, depth) {
        if (!node) return;

        layout(node.left, depth + 1);

        node.x = 80 + index * 125;
        node.y = 65 + depth * 105;

        index++;
        maxDepth = Math.max(maxDepth, depth);
        nodes.push(node);

        layout(node.right, depth + 1);
    }

    layout(intervalRoot, 0);

    svg.setAttribute("width", Math.max(650, index * 125 + 50));
    svg.setAttribute("height", Math.max(430, (maxDepth + 1) * 105 + 60));

    nodes.forEach(node => {
        if (node.left)
            drawLine(svg, node, node.left);

        if (node.right)
            drawLine(svg, node, node.right);
    });

    nodes.forEach(node => {
        drawCircle(
            svg, node.x, node.y,
            `${node.low},${node.high}`,
            "#2563eb", 31
        );

        const maxText = svgElement("text", {
            x: node.x,
            y: node.y + 49,
            fill: "#70b7ff",
            "font-size": 13,
            "text-anchor": "middle"
        });

        maxText.textContent = "Max: " + node.max;
        svg.appendChild(maxText);
    });
}

window.insertInterval = function() {
    const low = Number(document.getElementById("ilo").value);
    const high = Number(document.getElementById("ihi").value);

    if (
        document.getElementById("ilo").value === "" ||
        document.getElementById("ihi").value === "" ||
        !Number.isFinite(low) ||
        !Number.isFinite(high) ||
        low > high
    ) {
        document.getElementById("istatus").textContent =
            "Enter a valid interval (start must be <= end).";
        return;
    }

    intervalRoot = insertIntervalNode(intervalRoot, low, high);

    document.getElementById("istatus").textContent =
        `Inserted interval [${low}, ${high}].`;

    drawIntervalTree();
};

window.searchInterval = function() {
    const low = Number(document.getElementById("qlo").value);
    const high = Number(document.getElementById("qhi").value);

    if (
        document.getElementById("qlo").value === "" ||
        document.getElementById("qhi").value === "" ||
        low > high
    ) {
        document.getElementById("istatus").textContent =
            "Enter a valid search interval.";
        return;
    }

    const results = findOverlaps(intervalRoot, low, high);

    document.getElementById("istatus").textContent =
        results.length
            ? "Overlapping intervals: " + results.join(", ")
            : "No overlapping intervals found.";
};

window.resetInterval = function() {
    intervalRoot = null;
    document.getElementById("intervalSVG").innerHTML = "";
    document.getElementById("istatus").textContent = "Interval Tree reset.";
};

// ==========================================
// 2. SEGMENT TREE
// ==========================================

let segmentArray = [];
let segmentRoot = null;

class SegmentNode {
    constructor(start, end, sum) {
        this.start = start;
        this.end = end;
        this.sum = sum;
        this.left = null;
        this.right = null;
    }
}

function buildSegmentNode(arr, start, end) {
    if (start > end) return null;

    if (start === end)
        return new SegmentNode(start, end, arr[start]);

    const mid = Math.floor((start + end) / 2);

    const node = new SegmentNode(start, end, 0);

    node.left = buildSegmentNode(arr, start, mid);
    node.right = buildSegmentNode(arr, mid + 1, end);

    node.sum = node.left.sum + node.right.sum;

    return node;
}

function rangeSum(node, left, right) {
    if (!node || right < node.start || left > node.end)
        return 0;

    if (left <= node.start && node.end <= right)
        return node.sum;

    return rangeSum(node.left, left, right) +
           rangeSum(node.right, left, right);
}

function updateSegmentNode(node, index, value) {
    if (!node || index < node.start || index > node.end)
        return;

    if (node.start === node.end) {
        node.sum = value;
        return;
    }

    updateSegmentNode(node.left, index, value);
    updateSegmentNode(node.right, index, value);

    node.sum = node.left.sum + node.right.sum;
}

function drawSegmentTree() {
    const svg = document.getElementById("segmentSVG");
    svg.innerHTML = "";

    if (!segmentRoot) return;

    const nodes = [];
    let index = 0;
    let maxDepth = 0;

    function layout(node, depth) {
        if (!node) return;

        layout(node.left, depth + 1);

        node.x = 70 + index * 105;
        node.y = 55 + depth * 100;

        index++;
        maxDepth = Math.max(maxDepth, depth);
        nodes.push(node);

        layout(node.right, depth + 1);
    }

    layout(segmentRoot, 0);

    svg.setAttribute("width", Math.max(650, index * 105 + 50));
    svg.setAttribute("height", Math.max(430, (maxDepth + 1) * 100 + 50));

    nodes.forEach(node => {
        if (node.left) drawLine(svg, node, node.left);
        if (node.right) drawLine(svg, node, node.right);
    });

    nodes.forEach(node => {
        drawCircle(
            svg,
            node.x,
            node.y,
            String(node.sum),
            "#059669",
            27
        );

        const label = svgElement("text", {
            x: node.x,
            y: node.y + 45,
            fill: "#aebbd0",
            "font-size": 12,
            "text-anchor": "middle"
        });

        label.textContent = `[${node.start},${node.end}]`;
        svg.appendChild(label);
    });
}

window.buildSegment = function() {
    const input = document.getElementById("segvalues").value;

    const arr = input.split(",").map(v => Number(v.trim()));

    if (
        !input.trim() ||
        arr.some(v => !Number.isFinite(v)) ||
        arr.length > 32
    ) {
        document.getElementById("sstatus").textContent =
            "Enter up to 32 valid comma-separated numbers.";
        return;
    }

    segmentArray = arr;
    segmentRoot = buildSegmentNode(arr, 0, arr.length - 1);

    document.getElementById("sstatus").textContent =
        "Segment Tree created successfully.";

    drawSegmentTree();
};

window.querySegment = function() {
    if (!segmentRoot) {
        document.getElementById("sstatus").textContent =
            "Build the tree first.";
        return;
    }

    const left = Number(document.getElementById("slo").value);
    const right = Number(document.getElementById("shi").value);

    if (
        document.getElementById("slo").value === "" ||
        document.getElementById("shi").value === "" ||
        !Number.isInteger(left) ||
        !Number.isInteger(right) ||
        left < 0 ||
        right >= segmentArray.length ||
        left > right
    ) {
        document.getElementById("sstatus").textContent =
            "Enter a valid index range.";
        return;
    }

    const result = rangeSum(segmentRoot, left, right);

    document.getElementById("sstatus").textContent =
        `Range Sum [${left}, ${right}] = ${result}`;
};

window.updateSegment = function() {
    if (!segmentRoot) {
        document.getElementById("sstatus").textContent =
            "Build the tree first.";
        return;
    }

    const index = Number(document.getElementById("sindex").value);
    const value = Number(document.getElementById("svalue").value);

    if (
        document.getElementById("sindex").value === "" ||
        document.getElementById("svalue").value === "" ||
        !Number.isInteger(index) ||
        index < 0 ||
        index >= segmentArray.length ||
        !Number.isFinite(value)
    ) {
        document.getElementById("sstatus").textContent =
            "Enter a valid index and value.";
        return;
    }

    segmentArray[index] = value;

    updateSegmentNode(segmentRoot, index, value);

    document.getElementById("sstatus").textContent =
        `Updated index ${index} to ${value}.`;

    drawSegmentTree();
};

// ==========================================
// 3. UNION-FIND TREE
// ==========================================

let parent = [];
let rank = [];
let unionElements = [];

function findParent(x) {
    if (parent[x] !== x)
        parent[x] = findParent(parent[x]);

    return parent[x];
}

function union(a, b) {
    let rootA = findParent(a);
    let rootB = findParent(b);

    if (rootA === rootB) return false;

    if (rank[rootA] < rank[rootB]) {
        parent[rootA] = rootB;
    } else if (rank[rootA] > rank[rootB]) {
        parent[rootB] = rootA;
    } else {
        parent[rootB] = rootA;
        rank[rootA]++;
    }

    return true;
}

function drawUnionTree() {
    const svg = document.getElementById("unionSVG");
    svg.innerHTML = "";

    if (!parent.length) return;

    const roots = [];

    for (let i = 0; i < parent.length; i++) {
        if (parent[i] === i) roots.push(i);
    }

    const positions = new Map();
    const children = new Map();

    for (let i = 0; i < parent.length; i++) {
        if (parent[i] !== i) {
            if (!children.has(parent[i]))
                children.set(parent[i], []);

            children.get(parent[i]).push(i);
        }
    }

    let groupIndex = 0;

    function layout(node, depth, groupX) {
        const kids = children.get(node) || [];

        if (kids.length === 0) {
            const x = groupX + positions.size * 0;
            const leafIndex = leafCounters.get(groupX) || 0;
            leafCounters.set(groupX, leafIndex + 1);

            positions.set(node, {
                x: groupX + leafIndex * 75,
                y: 65 + depth * 95
            });

            return;
        }

        kids.forEach(child => layout(child, depth + 1, groupX));

        const childPositions = kids.map(child => positions.get(child));
        const x = childPositions.reduce((sum, p) => sum + p.x, 0) / childPositions.length;

        positions.set(node, {
            x,
            y: 65 + depth * 95
        });
    }

    const leafCounters = new Map();

    roots.forEach(root => {
        leafCounters.set(groupIndex * 280, 0);
        layout(root, 0, groupIndex * 280 + 60);
        groupIndex++;
    });

    const maxX = Math.max(
        650,
        ...Array.from(positions.values()).map(p => p.x + 70)
    );

    const maxY = Math.max(
        430,
        ...Array.from(positions.values()).map(p => p.y + 90)
    );

    svg.setAttribute("width", maxX);
    svg.setAttribute("height", maxY);

    for (let i = 0; i < parent.length; i++) {
        if (parent[i] !== i) {
            drawLine(svg, positions.get(parent[i]), positions.get(i));
        }
    }

    for (let i = 0; i < parent.length; i++) {
        const p = positions.get(i);

        drawCircle(
            svg,
            p.x,
            p.y,
            String(i),
            parent[i] === i ? "#7c3aed" : "#2563eb",
            24
        );
    }
}

window.buildUnion = function() {
    const input = document.getElementById("uelements").value;

    const values = input.split(",").map(v => Number(v.trim()));

    if (
        !input.trim() ||
        values.some(v => !Number.isSafeInteger(v)) ||
        new Set(values).size !== values.length ||
        values.length > 30
    ) {
        document.getElementById("ustatus").textContent =
            "Enter up to 30 unique integer elements.";
        return;
    }

    unionElements = values;

    parent = values.map((_, i) => i);
    rank = values.map(() => 0);

    document.getElementById("ustatus").textContent =
        "Disjoint sets created successfully.";

    drawUnionTree();
};

function getUnionIndices() {
    const a = Number(document.getElementById("ua").value);
    const b = Number(document.getElementById("ub").value);

    const i = unionElements.indexOf(a);
    const j = unionElements.indexOf(b);

    if (
        document.getElementById("ua").value === "" ||
        document.getElementById("ub").value === "" ||
        i === -1 || j === -1
    ) {
        document.getElementById("ustatus").textContent =
            "Enter two elements from the created sets.";
        return null;
    }

    return [i, j];
}

window.unionSets = function() {
    if (!parent.length) {
        document.getElementById("ustatus").textContent =
            "Create sets first.";
        return;
    }

    const indices = getUnionIndices();
    if (!indices) return;

    const [a, b] = indices;

    const merged = union(a, b);

    document.getElementById("ustatus").textContent =
        merged
            ? `Union(${unionElements[a]}, ${unionElements[b]}) completed.`
            : "Both elements already belong to the same set.";

    drawUnionTree();
};

window.findSet = function() {
    if (!parent.length) {
        document.getElementById("ustatus").textContent =
            "Create sets first.";
        return;
    }

    const indices = getUnionIndices();
    if (!indices) return;

    const [a, b] = indices;

    const rootA = findParent(a);
    const rootB = findParent(b);

    document.getElementById("ustatus").textContent =
        `${unionElements[a]} belongs to set ${unionElements[rootA]}. ` +
        `${unionElements[b]} belongs to set ${unionElements[rootB]}. ` +
        (rootA === rootB ? "They are connected." : "They are not connected.");

    drawUnionTree();
};

window.resetUnion = function() {
    parent = unionElements.map((_, i) => i);
    rank = unionElements.map(() => 0);

    document.getElementById("ustatus").textContent =
        "All elements reset to individual sets.";

    drawUnionTree();
};
