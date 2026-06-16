const MapController = {
  // Initialize the controller with the model and the view.
  // This sets up route inputs, traffic controls, and initial rendering.
  init(model, view) {
    this.model = model;
    this.view = view;
    this.startNode = this.model.getDefaultStartNode();
    this.goalNode = this.model.getDefaultGoalNode();
    this.trafficWeights = this.model.generateRandomCongestionWeights();
    this.route = null;
    this.rankedRoutes = [];
    this.selectedRouteIndex = 0;
    this.view.renderRouteControls(
      this.model.nodes,
      this.startNode,
      this.goalNode,
      (startNode, goalNode) => this.updateRouteTarget(startNode, goalNode)
    );
    this.view.renderSpeedControl(
      this.model.vehicleSpeed,
      (value) => this.updateVehicleSpeed(value)
    );
    this.render();
  },

  render() {
    // Recompute route options and redraw map and summary every time the state changes.
    this.rankedRoutes = this.model.findRankedRoutes(
      this.startNode,
      this.goalNode,
      this.trafficWeights,
      5
    );
    if (this.selectedRouteIndex >= this.rankedRoutes.length) {
      this.selectedRouteIndex = 0;
    }
    this.route = this.rankedRoutes[this.selectedRouteIndex] || this.model.buildRouteResult([], this.trafficWeights);
    this.view.clearMap();
    this.renderEdges();
    this.renderNodes();
    this.renderRouteOptions();
    this.renderRouteSummary();
  },

  renderEdges() {
    const routePairs = new Set(
      this.route.path.slice(0, -1).map((node, index) => `${node}-${this.route.path[index + 1]}`)
    );

    this.model.edges.forEach(([from, to, distance]) => {
      this.view.renderEdge({
        from,
        to,
        distance,
        fromNode: this.model.nodes[from],
        toNode: this.model.nodes[to],
        isRoute: routePairs.has(`${from}-${to}`) || routePairs.has(`${to}-${from}`),
        congestionFrom: this.trafficWeights[from] || 0,
        congestionTo: this.trafficWeights[to] || 0
      });
    });
  },

  renderNodes() {
    Object.entries(this.model.nodes).forEach(([id, node]) => {
      this.view.renderNode(id, node, {
        startNode: this.startNode,
        goalNode: this.goalNode,
        congestion: this.trafficWeights[id] || 0
      });
    });
  },

  renderRouteSummary() {
    this.route.segments.forEach((segment) => {
      this.view.renderRouteSegment(segment);
    });

    this.view.renderSummary(
      this.route.totalDistance,
      this.route.totalCost,
      this.route.totalTime,
      this.route.path
    );
  },

  renderRouteOptions() {
    this.view.renderRouteOptions(
      this.rankedRoutes,
      this.selectedRouteIndex,
      (index) => this.selectRoute(index)
    );
  },

  selectRoute(index) {
    this.selectedRouteIndex = index;
    this.render();
  },

  updateRouteTarget(startNode, goalNode) {
    this.startNode = startNode;
    this.goalNode = goalNode;
    this.selectedRouteIndex = 0;
    this.render();
  },

  updateVehicleSpeed(value) {
    this.model.setVehicleSpeed(value);
    this.selectedRouteIndex = 0;
    this.render();
  }
};

MapController.init(MapModel, MapView);
