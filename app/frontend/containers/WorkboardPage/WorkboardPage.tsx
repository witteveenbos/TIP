import { dropTargetForElements } from '@atlaskit/pragmatic-drag-and-drop/element/adapter';
import { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';

import CreateItemModal from './CreateItemModal';
import EditItemModal from './EditItemModal';
import ProjectCard from './ProjectCard';
import SwimmingLaneColumn from './SwimmingLaneColumn';
import styles from './WorkboardPage.module.css';
import {
    PHASE_CHOICES,
    Project,
    WorkboardPageProps,
    WorkboardProject,
} from './Workboardpage';
import { useWorkboardProjects } from './useWorkboardProjects';
import { postRequest } from '@/api/requests';

const WorkboardMap = dynamic(() => import('./WorkboardMap'), { ssr: false });

const WorkboardPage = ({
    id,
    title = 'Workboard',
    phase,
    username,
    organization,
    isAdmin,
    swimmingLanes = [],
}: WorkboardPageProps) => {
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [editingProject, setEditingProject] = useState<Project | null>(null);
    const [view, setView] = useState<'lanes' | 'map'>('lanes');
    const inventoryColumnRef = useRef<HTMLElement>(null);
    const [isInventoryDraggedOver, setIsInventoryDraggedOver] = useState(false);

    const {
        projects,
        isCreating,
        createError,
        isUpdating,
        updateError,
        isDeleting,
        modifications,
        isLoadingModifications,
        handleProjectDrop,
        handleCreateItem: createItem,
        handleUpdateItem: updateItem,
        handleDeleteItem,
        clearCreateError,
        clearUpdateError,
    } = useWorkboardProjects({
        pageId: id,
        editingProject,
        onEditComplete: () => setEditingProject(null),
    });

    useEffect(() => {
        const column = inventoryColumnRef.current;
        if (!column) {
            return;
        }

        return dropTargetForElements({
            element: column,
            getData: () => ({
                type: 'swimming-lane',
                label: 'Voorraad',
            }),
            onDrop: ({ source, location }) => {
                if (
                    location.current.dropTargets[0]?.data.type !==
                    'swimming-lane'
                ) {
                    setIsInventoryDraggedOver(false);
                    return;
                }
                const projectId = source.data.projectId;
                if (
                    source.data.type === 'project' &&
                    typeof projectId === 'number'
                ) {
                    handleProjectDrop(projectId, 0);
                }
                setIsInventoryDraggedOver(false);
            },
            onDragEnter: () => setIsInventoryDraggedOver(true),
            onDragLeave: () => setIsInventoryDraggedOver(false),
        });
    }, [handleProjectDrop]);

    const canEditProject = (project: WorkboardProject) =>
        'description' in project &&
        (Boolean(isAdmin) ||
            (phase?.toLowerCase() === 'inzicht & invoeren' &&
                Boolean(organization) &&
                project.organization === organization));
    const organizations = Array.from(
        new Set(projects.map((project) => project.organization).filter(Boolean))
    );

    const handleCreateItem = async (
        itemTitle: string,
        description: string,
        type: Project['type'],
        sizeMw: number,
        status: number,
        acmPrio: number,
        secret: number,
        latitude: number | null,
        longitude: number | null
    ) => {
        const created = await createItem({
            title: itemTitle,
            description,
            type,
            size_mw: sizeMw,
            acm_prio: acmPrio,
            secret: secret,
            status,
            latitude,
            longitude,
        });
        if (created) {
            setIsCreateModalOpen(false);
        }
    };

    const handleUpdateItem = async (
        itemTitle: string,
        description: string,
        type: Project['type'],
        sizeMw: number,
        status: number,
        acmPrio: number,
        secret: number,
        latitude: number | null,
        longitude: number | null
    ) => {
        return updateItem({
            title: itemTitle,
            description,
            type,
            size_mw: sizeMw,
            acm_prio: acmPrio,
            secret: secret,
            status,
            latitude,
            longitude,
        });
    };

    const WAGTAIL_API_URL = '/wt/api/nextjs';

    const handleLogout = async () => {
        try {
            await postRequest(`${WAGTAIL_API_URL}/v1/logout/`, {});
            // Redirect to home page after logout
            window.location.href = '/';
        } catch (error) {
            console.error('Logout failed:', error);
            // Even if the API call fails, redirect to home
            window.location.href = '/';
        }
    };

    return (
        <>
            <main className={styles.page}>
                {username &&
                    <header className={styles.logoutmenu}>
                        <small>Ingelogd als {username} &nbsp; ({organization})</small> <button onClick={handleLogout}><small className={styles.badge}>Log uit</small></button>
                    </header>
                }
                <header className={styles.header}>
                    <ul>
                        {PHASE_CHOICES.map((phaseChoice) => {
                            const isActive =
                                phase === phaseChoice.label ||
                                phase === String(phaseChoice.value);

                            return (
                                <li
                                    aria-current={isActive ? 'step' : undefined}
                                    className={isActive ? styles.active : undefined}
                                    key={phaseChoice.value}>
                                    <span>{phaseChoice.value}</span>
                                    <span>{phaseChoice.label}</span>
                                </li>
                            );
                        })}
                    </ul>
                    <ul className={styles.subheader}>
                        <li>
                            <span className={styles.subheader__description}>
                                {
                                    PHASE_CHOICES.find(
                                        (phaseChoice) => phaseChoice.label === phase
                                    ).description
                                }
                            </span>
                            <span className={styles.badgelist}>
                                {organizations.map((projectOrganization) => (
                                    <small
                                        className={styles.badge}
                                        key={projectOrganization}>
                                        {projectOrganization}
                                    </small>
                                ))}
                            </span>
                        </li>
                    </ul>
                </header>

                <div className={styles.viewToggle} aria-label="Werkboardweergave">
                    <button
                        aria-pressed={view === 'lanes'}
                        className={styles.secondaryButton}
                        onClick={() => setView('lanes')}
                        type="button">
                        Lanes
                    </button>
                    <button
                        aria-pressed={view === 'map'}
                        className={styles.secondaryButton}
                        onClick={() => setView('map')}
                        type="button">
                        Kaart
                    </button>
                </div>
                {view === 'map' ? (
                    <WorkboardMap
                        className={styles.boardMap}
                        lanes={[
                            { index: 0, label: 'Voorraad' },
                            ...swimmingLanes.map((lane, index) => ({
                                index: index + 1,
                                label: lane.label,
                            })),
                        ]}
                        projects={projects}
                    />
                ) : (
                <section className={styles.board} aria-label="Swimming lanes">
                    <article
                        className={`${styles.column} ${
                            isInventoryDraggedOver
                                ? styles.columnDraggedOver
                                : ''
                        }`}
                        ref={inventoryColumnRef}>
                        <div className={styles.laneHeader}>
                            <div>
                                <p className={styles.laneNumber}>Voorraad</p>
                            </div>
                            <button
                                className={styles.primaryButton}
                                onClick={() => {
                                    clearCreateError();
                                    setIsCreateModalOpen(true);
                                }}
                                type="button">
                                Nieuw item
                            </button>
                        </div>
                        <div className={styles.projects}>
                            {projects
                                .filter((project) => project.lane === 0)
                                .map((project) => (
                                    <ProjectCard
                                        key={project.id}
                                        canDrag={
                                            Boolean(isAdmin) ||
                                            (phase?.toLowerCase() !==
                                                'samenwerksessie' &&
                                                Boolean(organization) &&
                                                project.organization ===
                                                organization)
                                        }
                                        canEdit={canEditProject(project)}
                                        laneIndex={0}
                                        onEdit={(selectedProject) => {
                                            clearUpdateError();
                                            setEditingProject(selectedProject);
                                        }}
                                        onProjectDrop={handleProjectDrop}
                                        project={project}
                                    />
                                ))}
                        </div>
                    </article>
                    {swimmingLanes.map((lane, index) => (
                        <SwimmingLaneColumn
                            index={index + 1}
                            lane={lane}
                            key={lane.label}
                            projects={projects.filter(
                                (project) => project.lane === index + 1
                            )}
                            userOrganization={organization}
                            isAdmin={isAdmin}
                            phase={phase}
                            canEdit={canEditProject}
                            onEdit={(selectedProject) => {
                                clearUpdateError();
                                setEditingProject(selectedProject);
                            }}
                            onProjectDrop={handleProjectDrop}
                        />
                    ))}
                </section>
                )}
                <CreateItemModal
                    error={createError}
                    isOpen={isCreateModalOpen}
                    isSubmitting={isCreating}
                    onClose={() => setIsCreateModalOpen(false)}
                    onSubmit={handleCreateItem}
                />
                {editingProject && (
                    <EditItemModal
                        error={updateError}
                        isOpen={true}
                        isSubmitting={isUpdating || isDeleting}
                        onClose={() => setEditingProject(null)}
                        onDelete={handleDeleteItem}
                        onSubmit={handleUpdateItem}
                        project={editingProject}
                        modifications={modifications}
                        isLoadingModifications={isLoadingModifications}
                    />
                )}
            </main>
        </>
    );
};

export default WorkboardPage;
