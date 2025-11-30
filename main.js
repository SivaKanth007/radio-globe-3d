const { useState, useEffect, useRef, useMemo } = React;
const { createRoot } = ReactDOM;
const Globe = window.Globe;

// --- API Service ---
const RADIO_BROWSER_API_BASE = 'https://de1.api.radio-browser.info/json';

const RadioBrowserApi = {
    searchStations: async (params) => {
        const query = new URLSearchParams(params).toString();
        try {
            const response = await fetch(`${RADIO_BROWSER_API_BASE}/stations/search?${query}`);
            if (!response.ok) throw new Error('Network response was not ok');
            return await response.json();
        } catch (error) {
            console.error("Error searching stations:", error);
            return [];
        }
    },
    getTopStations: async (limit = 1000) => {
        try {
            const response = await fetch(`${RADIO_BROWSER_API_BASE}/stations/topclick?limit=${limit}&has_geo_info=true`);
            if (!response.ok) throw new Error('Network response was not ok');
            return await response.json();
        } catch (error) {
            console.error("Error fetching top stations:", error);
            return [];
        }
    },
    getStationsByLocation: async (lat, lng, limit = 100) => {
        try {
            // Search for stations within ~50km (approximate via lat/long delta)
            // Radio Browser API supports 'lat' and 'long' and 'radius' (in meters) for search
            // But 'stations/search' with lat/long/radius is the standard way.
            const response = await fetch(`${RADIO_BROWSER_API_BASE}/stations/search?lat=${lat}&long=${lng}&radius=50000&limit=${limit}`);
            if (!response.ok) throw new Error('Network response was not ok');
            return await response.json();
        } catch (error) {
            console.error("Error fetching local stations:", error);
            return [];
        }
    }
};

// --- Components ---

const AudioPlayer = ({ station, isPlaying, onTogglePlay }) => {
    const audioRef = useRef(null);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (station && audioRef.current) {
            audioRef.current.src = station.url_resolved || station.url;
            if (isPlaying) {
                const playPromise = audioRef.current.play();
                if (playPromise !== undefined) {
                    playPromise.catch(e => {
                        console.error("Playback error:", e);
                        setError("Playback failed. Stream might be offline.");
                    });
                }
            }
        }
    }, [station]);

    useEffect(() => {
        if (audioRef.current) {
            if (isPlaying) {
                const playPromise = audioRef.current.play();
                if (playPromise !== undefined) {
                    playPromise.catch(e => console.error("Play error:", e));
                }
            } else {
                audioRef.current.pause();
            }
        }
    }, [isPlaying]);

    if (!station) return null;

    return (
        <div className="audio-player glass-panel interactive">
            <div className="station-info">
                <h3>{station.name}</h3>
                <p>{station.country} - {station.language}</p>
                {error && <span className="error" style={{ color: '#ff6b6b' }}>{error}</span>}
            </div>
            <div className="controls">
                <button onClick={onTogglePlay} className="play-btn">
                    {isPlaying ? 'Pause' : 'Play'}
                </button>
                <audio
                    ref={audioRef}
                    onError={(e) => setError("Stream error")}
                    onPlaying={() => setError(null)}
                />
            </div>
        </div>
    );
};

const SearchPanel = ({ onStationSelect, onLocateMe }) => {
    const [query, setQuery] = useState('');
    const [results, setResults] = useState([]);
    const [loading, setLoading] = useState(false);

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!query.trim()) return;

        setLoading(true);
        const stations = await RadioBrowserApi.searchStations({ name: query, limit: 20, has_geo_info: true });
        setResults(stations);
        setLoading(false);
    };

    return (
        <div className="search-panel glass-panel interactive">
            <form onSubmit={handleSearch}>
                <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search stations..."
                    style={{ width: '100%', padding: '0.5rem', marginBottom: '0.5rem', borderRadius: '4px', border: 'none' }}
                />
                <button type="submit" disabled={loading} style={{ width: '100%', padding: '0.5rem', cursor: 'pointer' }}>Search</button>
            </form>

            <button onClick={onLocateMe} className="locate-btn">
                📍 Locate Me & Find Local Radio
            </button>

            <div className="results-list" style={{ maxHeight: '200px', overflowY: 'auto', marginTop: '1rem' }}>
                {results.map(station => (
                    <div key={station.stationuuid} className="result-item" onClick={() => onStationSelect(station)} style={{ padding: '0.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', cursor: 'pointer' }}>
                        <strong>{station.name}</strong><br />
                        <small>{station.country}</small>
                    </div>
                ))}
            </div>
        </div>
    );
};

const GlobeViz = ({ stations, onStationSelect, selectedStation, userLocation }) => {
    const globeEl = useRef();

    const pointsData = useMemo(() => {
        return stations.filter(s => s.geo_lat && s.geo_long).map(s => ({
            lat: parseFloat(s.geo_lat),
            lng: parseFloat(s.geo_long),
            size: 0.5,
            color: s.stationuuid === selectedStation?.stationuuid ? '#ff4081' : '#00e5ff',
            ...s
        }));
    }, [stations, selectedStation]);

    useEffect(() => {
        if (globeEl.current) {
            // Disable auto-rotation as requested
            globeEl.current.controls().autoRotate = false;
            globeEl.current.controls().enableZoom = true;
        }
    }, []);

    useEffect(() => {
        if (selectedStation && selectedStation.geo_lat && selectedStation.geo_long && globeEl.current) {
            globeEl.current.pointOfView({
                lat: parseFloat(selectedStation.geo_lat),
                lng: parseFloat(selectedStation.geo_long),
                altitude: 1.5
            }, 1000);
        }
    }, [selectedStation]);

    useEffect(() => {
        if (userLocation && globeEl.current) {
            globeEl.current.pointOfView({
                lat: userLocation.lat,
                lng: userLocation.lng,
                altitude: 0.5 // Zoom in closer for local view
            }, 2000);
        }
    }, [userLocation]);

    return (
        <Globe
            ref={globeEl}
            globeImageUrl="//unpkg.com/three-globe/example/img/earth-night.jpg"
            backgroundImageUrl="//unpkg.com/three-globe/example/img/night-sky.png"
            pointsData={pointsData}
            pointAltitude={0.02}
            pointColor="color"
            pointRadius="size"
            onPointClick={onStationSelect}
            pointLabel={d => `
                <div style="background: rgba(0,0,0,0.8); color: white; padding: 4px; border-radius: 4px; font-family: sans-serif;">
                    <b>${d.name}</b><br/>
                    ${d.country}
                </div>
            `}
        />
    );
};

const App = () => {
    const [stations, setStations] = useState([]);
    const [selectedStation, setSelectedStation] = useState(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [userLocation, setUserLocation] = useState(null);

    useEffect(() => {
        // Load initial top stations (increased limit)
        RadioBrowserApi.getTopStations(1000).then(setStations);
    }, []);

    const handleStationSelect = (station) => {
        setSelectedStation(station);
        setIsPlaying(true);
    };

    const handleLocateMe = () => {
        if (navigator.geolocation) {
            navigator.geolocation.getCurrentPosition(async (position) => {
                const { latitude, longitude } = position.coords;
                setUserLocation({ lat: latitude, lng: longitude });

                // Fetch local stations
                const localStations = await RadioBrowserApi.getStationsByLocation(latitude, longitude);
                if (localStations.length > 0) {
                    // Merge local stations with existing ones, avoiding duplicates
                    setStations(prev => {
                        const existingIds = new Set(prev.map(s => s.stationuuid));
                        const newStations = localStations.filter(s => !existingIds.has(s.stationuuid));
                        return [...newStations, ...prev];
                    });
                    // Auto-select the first local station
                    handleStationSelect(localStations[0]);
                } else {
                    alert("No local radio stations found nearby.");
                }
            }, (error) => {
                console.error("Geolocation error:", error);
                alert("Could not get your location. Please enable location services.");
            });
        } else {
            alert("Geolocation is not supported by this browser.");
        }
    };

    return (
        <div className="app-container">
            <div className="globe-container" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%' }}>
                <GlobeViz
                    stations={stations}
                    onStationSelect={handleStationSelect}
                    selectedStation={selectedStation}
                    userLocation={userLocation}
                />
            </div>
            <div className="ui-overlay overlay-container">
                <div className="top-left glass-panel interactive" style={{ maxWidth: '300px' }}>
                    <h1 className="app-title" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>Radio Globe 3D</h1>
                    <SearchPanel onStationSelect={handleStationSelect} onLocateMe={handleLocateMe} />
                </div>

                <div className="bottom-center" style={{ width: '100%', display: 'flex', justifyContent: 'center', paddingBottom: '2rem' }}>
                    {selectedStation && (
                        <div style={{ maxWidth: '400px', width: '100%' }}>
                            <AudioPlayer
                                station={selectedStation}
                                isPlaying={isPlaying}
                                onTogglePlay={() => setIsPlaying(!isPlaying)}
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

const root = createRoot(document.getElementById('root'));
root.render(<App />);
