import dynamic from 'next/dynamic';
import type { ReactNode } from 'react';
import { FormEvent, useEffect, useState } from 'react';

import styles from './WorkboardPage.module.css';
import {
    ACM_PRIO_OPTIONS,
    ProjectType,
    SECRET_OPTIONS,
    STATUS_OPTIONS,
    TYPE_OPTIONS,
} from './Workboardpage';

const WorkboardMap = dynamic(() => import('./WorkboardMap'), { ssr: false });

export type ItemFormValues = {
    title: string;
    description: string;
    type: ProjectType;
    sizeMw: number;
    status: number;
    acmPrio: number;
    secret: number;
    latitude: number | null;
    longitude: number | null;
};

interface ItemFormProps {
    initialValues: ItemFormValues;
    lane?: number;
    isSubmitting: boolean;
    error?: string;
    submitLabel: string;
    submittingLabel: string;
    idPrefix: string;
    onCancel: () => void;
    onSubmit: (values: ItemFormValues) => void;
    renderAdditionalActions?: () => ReactNode;
}

const ItemForm = ({
    initialValues,
    lane,
    isSubmitting,
    error,
    submitLabel,
    submittingLabel,
    idPrefix,
    onCancel,
    onSubmit,
    renderAdditionalActions,
}: ItemFormProps) => {
    const [title, setTitle] = useState(initialValues.title);
    const [description, setDescription] = useState(initialValues.description);
    const [type, setType] = useState<ProjectType>(initialValues.type);
    const [sizeMw, setSizeMw] = useState(String(initialValues.sizeMw));
    const [status, setStatus] = useState(initialValues.status);
    const [acmPrio, setAcmPrio] = useState(initialValues.acmPrio);
    const [secret, setSecret] = useState(initialValues.secret);
    const [latitude, setLatitude] = useState<number | null>(
        initialValues.latitude === null ? null : Number(initialValues.latitude)
    );
    const [longitude, setLongitude] = useState<number | null>(
        initialValues.longitude === null
            ? null
            : Number(initialValues.longitude)
    );

    useEffect(() => {
        setTitle(initialValues.title);
        setDescription(initialValues.description);
        setType(initialValues.type);
        setSizeMw(String(initialValues.sizeMw));
        setStatus(initialValues.status);
        setAcmPrio(initialValues.acmPrio);
        setSecret(initialValues.secret);
        setLatitude(
            initialValues.latitude === null
                ? null
                : Number(initialValues.latitude)
        );
        setLongitude(
            initialValues.longitude === null
                ? null
                : Number(initialValues.longitude)
        );
    }, [initialValues]);

    const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        onSubmit({
            title,
            description,
            type,
            sizeMw: Number(sizeMw),
            status,
            acmPrio,
            secret,
            latitude,
            longitude,
        });
    };

    return (
        <form className={styles.form} onSubmit={handleSubmit}>
            <div className={styles.formFields}>
                <label htmlFor={`${idPrefix}-title`}>Titel</label>
                <input
                    autoFocus
                    id={`${idPrefix}-title`}
                    onChange={(event) => setTitle(event.target.value)}
                    required
                    value={title}
                />
                <label htmlFor={`${idPrefix}-description`}>Omschrijving</label>
                <textarea
                    id={`${idPrefix}-description`}
                    onChange={(event) => setDescription(event.target.value)}
                    rows={5}
                    value={description}
                />
                <label htmlFor={`${idPrefix}-type`}>Type</label>
                <select
                    id={`${idPrefix}-type`}
                    onChange={(event) =>
                        setType(event.target.value as ProjectType)
                    }
                    value={type}>
                    {TYPE_OPTIONS.map((option) => (
                        <option key={option} value={option}>
                            {option}
                        </option>
                    ))}
                </select>
                <label htmlFor={`${idPrefix}-size-mw`}>Grootte (MW)</label>
                <input
                    id={`${idPrefix}-size-mw`}
                    min="0"
                    onChange={(event) => setSizeMw(event.target.value)}
                    required
                    type="number"
                    value={sizeMw}
                />
                <label htmlFor={`${idPrefix}-status`}>Status</label>
                <select
                    id={`${idPrefix}-status`}
                    onChange={(event) => setStatus(Number(event.target.value))}
                    value={status}>
                    {STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.value}: {option.label}
                        </option>
                    ))}
                </select>
                <label htmlFor={`${idPrefix}-acm-prio`}>ACM prioriteit</label>
                <select
                    id={`${idPrefix}-acm-prio`}
                    onChange={(event) => setAcmPrio(Number(event.target.value))}
                    value={acmPrio}>
                    {ACM_PRIO_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.value}: {option.label}
                        </option>
                    ))}
                </select>
                <label htmlFor={`${idPrefix}-acm-secret`}>
                    Vertrouwelijkheid
                </label>
                <small>
                    <i>
                        Bij vertrouwelijke projecten worden alleen de kolommen
                        organisatie en Wattage getoond.
                    </i>
                </small>
                <select
                    id={`${idPrefix}-acm-secret`}
                    onChange={(event) => setSecret(Number(event.target.value))}
                    value={secret}>
                    {SECRET_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                            {option.label}
                        </option>
                    ))}
                </select>
            </div>
            <section className={styles.formMap}>
                <h3>Locatie</h3>
                <p>Klik op de kaart om de locatie van dit item te kiezen.</p>
                <WorkboardMap
                    className={styles.locationMap}
                    onLocationSelect={({
                        latitude: selectedLatitude,
                        longitude: selectedLongitude,
                    }) => {
                        setLatitude(selectedLatitude);
                        setLongitude(selectedLongitude);
                    }}
                    selectedLane={lane}
                    selectedLocation={{ latitude, longitude }}
                />
                {latitude !== null && longitude !== null && (
                    <button
                        className={styles.clearLocationButton}
                        onClick={() => {
                            setLatitude(null);
                            setLongitude(null);
                        }}
                        type="button">
                        Locatie wissen
                    </button>
                )}
            </section>
            {error && <p className={styles.formError}>{error}</p>}
            <div className={styles.modalActions}>
                {renderAdditionalActions?.()}
                <button
                    className={styles.secondaryButton}
                    onClick={onCancel}
                    type="button">
                    Annuleer
                </button>
                <button
                    className={styles.primaryButton}
                    disabled={isSubmitting}
                    type="submit">
                    {isSubmitting ? submittingLabel : submitLabel}
                </button>
            </div>
        </form>
    );
};

export default ItemForm;
