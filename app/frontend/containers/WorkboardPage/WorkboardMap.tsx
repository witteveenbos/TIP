import { divIcon, type LatLngBoundsExpression, type LatLngExpression } from 'leaflet';
import { useMemo } from 'react';
import { MapContainer, Marker, Popup, TileLayer, useMapEvents } from 'react-leaflet';

import styles from './WorkboardMap.module.css';
import type { WorkboardProject } from './Workboardpage';

type Location = {
    latitude: number;
    longitude: number;
};

type MapLane = {
    index: number;
    label: string;
};

const LANE_COLORS = [
    '#2d6a5b',
    '#a34f35',
    '#3769a5',
    '#9a6b00',
    '#76529b',
    '#187c82',
];

interface WorkboardMapProps {
    className?: string;
    projects?: WorkboardProject[];
    lanes?: MapLane[];
    selectedLane?: number;
    selectedLocation?: Location | null;
    onLocationSelect?: (location: Location) => void;
}

const isValidLocation = (latitude: number, longitude: number) =>
    Number.isFinite(latitude) &&
    Number.isFinite(longitude) &&
    latitude >= -90 &&
    latitude <= 90 &&
    longitude >= -180 &&
    longitude <= 180;

const MapClickHandler = ({
    onLocationSelect,
}: {
    onLocationSelect?: (location: Location) => void;
}) => {
    useMapEvents({
        click(event) {
            onLocationSelect?.({
                latitude: Number(event.latlng.lat.toFixed(6)),
                longitude: Number(event.latlng.lng.toFixed(6)),
            });
        },
    });

    return null;
};

const WorkboardMap = ({
    className,
    projects = [],
    lanes,
    selectedLane,
    selectedLocation = null,
    onLocationSelect,
}: WorkboardMapProps) => {
    const projectLocations = projects.flatMap((project) => {
        if (project.latitude == null || project.longitude == null) {
            return [];
        }

        const latitude = Number(project.latitude);
        const longitude = Number(project.longitude);
        return isValidLocation(latitude, longitude)
            ? [{ project, latitude, longitude }]
            : [];
    });
    const validSelectedLocation =
        selectedLocation &&
        isValidLocation(
            selectedLocation.latitude,
            selectedLocation.longitude
        )
            ? selectedLocation
            : null;
    const positions: LatLngExpression[] = [
        ...projectLocations.map(
            ({ latitude, longitude }) => [latitude, longitude] as LatLngExpression
        ),
        ...(validSelectedLocation
            ? [[
                  validSelectedLocation.latitude,
                  validSelectedLocation.longitude,
              ] as LatLngExpression]
            : []),
    ];
    const laneIcons = useMemo(
        () =>
            LANE_COLORS.map((color) =>
                divIcon({
                    className: styles.marker,
                    html: `<span style="--marker-color: ${color}"></span>`,
                    iconSize: [22, 22],
                    iconAnchor: [11, 11],
                })
            ),
        []
    );
    const selectedIcon = useMemo(
        () =>
            divIcon({
                className: `${styles.marker} ${styles.selectedMarker}`,
                html: `<span style="--marker-color: ${
                    selectedLane == null
                        ? '#a34f35'
                        : LANE_COLORS[
                              ((selectedLane % LANE_COLORS.length) +
                                  LANE_COLORS.length) %
                                  LANE_COLORS.length
                          ]
                }"></span>`,
                iconSize: [24, 24],
                iconAnchor: [12, 12],
            }),
        [selectedLane]
    );

    return (
        <div className={`${styles.wrapper} ${className ?? ''}`}>
            <MapContainer
                className={styles.map}
                scrollWheelZoom
                {...(positions.length > 1
                    ? { bounds: positions as LatLngBoundsExpression }
                    : {
                          center: positions[0] ?? [52.1, 5.3],
                          zoom: positions.length === 1 ? 12 : 7,
                      })}>
                <TileLayer
                    attribution='Kaartgegevens &copy; <a href="https://www.kadaster.nl">Kadaster</a>'
                    maxZoom={20}
                    url="https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/grijs/EPSG:3857/{z}/{x}/{y}.png"
                />
                <MapClickHandler onLocationSelect={onLocationSelect} />
                {projectLocations.map(({ project, latitude, longitude }) => (
                    <Marker
                        icon={
                            laneIcons[
                                ((project.lane % laneIcons.length) +
                                    laneIcons.length) %
                                    laneIcons.length
                            ]
                        }
                        key={project.id}
                        position={[latitude, longitude]}>
                        <Popup>{project.title}</Popup>
                    </Marker>
                ))}
                {validSelectedLocation && (
                    <Marker
                        icon={selectedIcon}
                        position={[
                            validSelectedLocation.latitude,
                            validSelectedLocation.longitude,
                        ]}>
                        <Popup>Geselecteerde locatie</Popup>
                    </Marker>
                )}
            </MapContainer>
            {lanes && lanes.length > 0 && (
                <aside aria-label="Legenda: projecten per lane" className={styles.legend}>
                    <strong>Projecten per lane</strong>
                    <ul>
                        {lanes.slice(0, LANE_COLORS.length).map((lane) => (
                            <li key={lane.index}>
                                <span
                                    aria-hidden="true"
                                    className={styles.legendSwatch}
                                    style={{
                                        backgroundColor:
                                            LANE_COLORS[
                                                ((lane.index % LANE_COLORS.length) +
                                                    LANE_COLORS.length) %
                                                    LANE_COLORS.length
                                            ],
                                    }}
                                />
                                {lane.label}
                            </li>
                        ))}
                    </ul>
                </aside>
            )}
        </div>
    );
};

export default WorkboardMap;
