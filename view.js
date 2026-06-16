const MapView = {
  elements: {
    edgeLayer: document.getElementById("edges"),
    labelLayer: document.getElementById("distanceLabels"),
    nodeLayer: document.getElementById("nodes"),
    edgeList: document.getElementById("edgeList"),
    routeList: document.getElementById("routeList"),
    routeOptions: document.getElementById("routeOptions"),
    totalDistance: document.getElementById("totalDistance"),
    totalCost: document.getElementById("totalCost"),
    totalTime: document.getElementById("totalTime"),
    routeStatus: document.getElementById("routeStatus"),
    startNode: document.getElementById("startNode"),
    goalNode: document.getElementById("goalNode"),
    vehicleSpeed: document.getElementById("vehicleSpeed")
  },

  svgEl(tag, attributes) {
    const element = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.entries(attributes).forEach(([key, value]) => element.setAttribute(key, value));
    return element;
  },

  getEdgeColor(congestion) {
    if (congestion >= 8) return "#c92a2a"; // merah tua
    if (congestion >= 4) return "#ff6b2d"; // oranye/merah
    if (congestion > 0) return "#ffb84d"; // oranye muda
    return "#9aa4b2"; // default abu-abu untuk lancar
  },

  clearMap() {
    this.elements.edgeLayer.replaceChildren();
    this.elements.labelLayer.replaceChildren();
    this.elements.nodeLayer.replaceChildren();
    this.elements.edgeList.replaceChildren();
    this.elements.routeList.replaceChildren();
    this.elements.routeOptions.replaceChildren();
  },

  // Create a simple label/value list item for route details.
  createListItem(label, value) {
    const item = document.createElement("li");
    const labelEl = document.createElement("span");
    const valueEl = document.createElement("strong");

    labelEl.textContent = label;
    valueEl.textContent = value;

    item.append(labelEl, valueEl);
    return item;
  },

  renderEdge(edge) {
    const { from, to, distance, fromNode, toNode, isRoute, congestionFrom = 0 } = edge;
    const dx = toNode.x - fromNode.x;
    const dy = toNode.y - fromNode.y;
    const length = Math.hypot(dx, dy) || 1;
    const angle = Math.atan2(dy, dx);
    const arrowX = (fromNode.x + toNode.x) / 2;
    const arrowY = (fromNode.y + toNode.y) / 2;
    const arrowSize = isRoute ? 13 : 11;
    const labelOffset = isRoute ? 24 : 20;
    const labelX = arrowX + (-dy / length) * labelOffset;
    const labelY = arrowY + (dx / length) * labelOffset;

    const strokeColor = this.getEdgeColor(Number(congestionFrom || 0));
    const strokeWidth = isRoute ? 4 : 2;

    this.elements.edgeLayer.appendChild(this.svgEl("line", {
      x1: fromNode.x,
      y1: fromNode.y,
      x2: toNode.x,
      y2: toNode.y,
      class: isRoute ? "edge route" : "edge",
      stroke: strokeColor,
      "stroke-width": strokeWidth
    }));

    const arrow = this.svgEl("path", {
      d: `M ${-arrowSize} ${-arrowSize / 2} L 0 0 L ${-arrowSize} ${arrowSize / 2}`,
      transform: `translate(${arrowX} ${arrowY}) rotate(${angle * 180 / Math.PI})`,
      fill: "none",
      stroke: strokeColor,
      "stroke-width": 3,
      "stroke-linecap": "round",
      "stroke-linejoin": "round"
    });
    this.elements.edgeLayer.appendChild(arrow);

    const label = this.svgEl("text", {
      x: labelX,
      y: labelY,
      "text-anchor": "middle",
      class: "distance-label"
    });
    label.textContent = `${distance} m`;
    this.elements.labelLayer.appendChild(label);

    this.elements.edgeList.appendChild(this.createListItem(`${from} - ${to}`, `${distance} m`));
  },

  getCongestionClass(value) {
    if (value >= 8) return " congestion-high";
    if (value >= 4) return " congestion-medium";
    if (value > 0) return " congestion-low";
    return "";
  },

  renderNode(id, node, options = {}) {
    const congestion = Number(options.congestion || 0);
    const isGoal = id === options.goalNode;
    const stateClass = [
      id === options.startNode ? " start" : "",
      isGoal ? " goal" : "",
      this.getCongestionClass(congestion)
    ].join("");

    if (isGoal) {
      const label = this.svgEl("text", {
        x: node.x - 190,
        y: node.y + 40,
        class: "destination-label"
      });
      label.textContent = "LOKASI";
      this.elements.nodeLayer.appendChild(label);
    }

    this.elements.nodeLayer.appendChild(this.svgEl("circle", {
      cx: node.x,
      cy: node.y,
      r: isGoal ? 13 : 6,
      class: `${isGoal ? "node-dot destination" : "node-dot"}${stateClass}`
    }));

    if (congestion > 0) {
      const congestionLabel = this.svgEl("text", {
        x: node.x,
        y: node.y + 24,
        "text-anchor": "middle",
        class: "congestion-label"
      });
      congestionLabel.textContent = congestion;
      this.elements.nodeLayer.appendChild(congestionLabel);
    }

    const label = this.svgEl("text", {
      x: node.x + 9,
      y: node.y - 9,
      class: isGoal ? "place-label" : "node-label"
    });
    label.textContent = isGoal ? node.name : id;
    this.elements.nodeLayer.appendChild(label);
  },

  // Format a duration value to hours/minutes for display.
  formatTime(minutes) {
    if (minutes >= 60) {
      const hours = Math.floor(minutes / 60);
      const mins = Math.round(minutes % 60);
      return `${hours} jam${mins ? ` ${mins} mnt` : ""}`;
    }
    return `${minutes.toFixed(1)} mnt`;
  },

  renderRouteSegment(segment) {
    const congestionText = segment.congestion > 0 ? `, macet ${segment.congestion}` : "";
    this.elements.routeList.appendChild(
      this.createListItem(
        `${segment.from} ke ${segment.to}`,
        `${segment.distance} m${congestionText} = ${segment.cost.toFixed(1)} biaya, ${this.formatTime(segment.time)}`
      )
    );
  },

  // Render summary panel and list the selected route path.
  renderSummary(totalDistance, totalCost, totalTime, path) {
    this.elements.totalDistance.textContent = `${totalDistance.toLocaleString("id-ID")} m`;
    this.elements.totalCost.textContent = totalCost.toFixed(1);
    this.elements.totalTime.textContent = this.formatTime(totalTime);
    this.elements.routeStatus.replaceChildren();

    const prefix = document.createElement("span");
    prefix.textContent = "Rute dipilih: ";
    this.elements.routeStatus.appendChild(prefix);

    path.forEach((nodeId, index) => {
      const node = document.createElement("strong");
      node.className = "route-chip";
      node.textContent = nodeId;
      this.elements.routeStatus.appendChild(node);

      if (index < path.length - 1) {
        const arrow = document.createElement("span");
        arrow.className = "route-arrow";
        arrow.textContent = "->";
        this.elements.routeStatus.appendChild(arrow);
      }
    });
  },

  renderRouteControls(nodes, startNode, goalNode, onChange) {
    const options = Object.entries(nodes).map(([id, node]) => ({ id, label: `${id} - ${node.name}` }));

    [this.elements.startNode, this.elements.goalNode].forEach((select) => {
      select.replaceChildren();
      options.forEach((option) => {
        const element = document.createElement("option");
        element.value = option.id;
        element.textContent = option.label;
        select.appendChild(element);
      });
    });

    this.elements.startNode.value = startNode;
    this.elements.goalNode.value = goalNode;

    this.elements.startNode.addEventListener("change", () => {
      onChange(this.elements.startNode.value, this.elements.goalNode.value);
    });

    this.elements.goalNode.addEventListener("change", () => {
      onChange(this.elements.startNode.value, this.elements.goalNode.value);
    });
  },

  renderRouteOptions(routes, selectedIndex, onSelect) {
    if (routes.length === 0) {
      const item = document.createElement("li");
      item.className = "route-option empty";
      item.textContent = "Tidak ada rute yang tersedia.";
      this.elements.routeOptions.appendChild(item);
      return;
    }

    routes.forEach((route, index) => {
      const item = document.createElement("li");
      const button = document.createElement("button");
      const title = document.createElement("strong");
      const path = document.createElement("span");
      const stats = document.createElement("small");

      item.className = "route-option";
      button.type = "button";
      button.className = index === selectedIndex ? "route-option-button selected" : "route-option-button";
      title.textContent = `Peringkat ${index + 1}${index === selectedIndex ? " - dipilih" : ""}`;
      path.textContent = route.path.join(" -> ");
      stats.textContent = `${route.totalDistance.toLocaleString("id-ID")} m | biaya ${route.totalCost.toFixed(1)} | ${this.formatTime(route.totalTime)}`;

      button.append(title, path, stats);
      button.addEventListener("click", () => onSelect(index));
      item.appendChild(button);
      this.elements.routeOptions.appendChild(item);
    });
  },

  // Render the vehicle speed input and keep the value inside the allowed range.
  renderSpeedControl(value, onChange) {
    this.elements.vehicleSpeed.value = value;
    this.elements.vehicleSpeed.addEventListener("input", () => {
      const speed = Math.max(5, Math.min(120, Number(this.elements.vehicleSpeed.value || 0)));
      this.elements.vehicleSpeed.value = speed;
      onChange(speed);
    });
  }
};
