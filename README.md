# Radio Globe 3D 🌍📻

A fully interactive 3D globe that lets you explore and listen to radio stations from around the world. Built with React, Three.js, and the Radio Browser API.

![Radio Globe Screenshot](https://raw.githubusercontent.com/vasturiano/react-globe.gl/master/example/img/earth-night.jpg)
*(Note: Replace this with your own screenshot after hosting)*

## Features

-   **Interactive 3D Globe**: Spin, zoom, and explore the world.
-   **Live Radio Streaming**: Click on any point to listen to the local station.
-   **Geolocation**: "Locate Me" button to find stations near you.
-   **Search**: Find stations by name or location.
-   **No-Build Architecture**: Runs directly in the browser with ES Modules (no Node.js build step required).

## Quick Start

### Prerequisites

-   Python 3.x (pre-installed on most systems)
-   An internet connection (to load dependencies)

### Installation

1.  **Clone the repository**:
    ```bash
    git clone https://github.com/YOUR_USERNAME/radio-globe-3d.git
    cd radio-globe-3d
    ```

2.  **Start the local server**:
    ```bash
    python -m http.server 8000
    ```

3.  **Open the application**:
    Open your browser and navigate to [http://localhost:8000](http://localhost:8000).

## Architecture

This project uses a unique "no-build" setup:
-   **React & ReactDOM**: Loaded via UMD from local vendor files.
-   **Three.js & React Globe GL**: Loaded via UMD from local vendor files.
-   **Babel Standalone**: Compiles JSX in the browser on the fly.
-   **Main Logic**: All application code resides in `main.js`.

## Technologies

-   [React](https://reactjs.org/)
-   [Three.js](https://threejs.org/)
-   [react-globe.gl](https://github.com/vasturiano/react-globe.gl)
-   [Radio Browser API](https://www.radio-browser.info/)

## License

MIT
