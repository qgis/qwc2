/**
 * Copyright 2017-2024 Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import {SET_EDIT_CONTEXT, CLEAR_EDIT_CONTEXT, ACQUIRE_EDIT_LOCK, RELEASE_EDIT_LOCK, EDIT_DATASET_CHANGED} from '../actions/editing';

const defaultState = {
    locks: {},
    revisions: {},
    contexts: {},
    currentContext: null
};

const nonZeroZCoordinate = (coordinates) => {
    return coordinates.find(entry => Array.isArray(entry[0]) ? nonZeroZCoordinate(entry) : entry.length >= 3 && entry[2] !== 0);
};

const checkNonZeroZ = (oldState, newState) => {
    // Only recompute if feature id in state changes
    if (!newState.feature) {
        return false;
    } else if (newState.feature.id !== oldState?.feature?.id || newState.datasetRevision !== undefined) {
        return nonZeroZCoordinate([newState.feature.geometry?.coordinates || []]) !== undefined;
    }
    return oldState?.geomNonZeroZ || false;
};

const checkGeomReadOnly = (editConfig) => {
    const simpleGeomType = (editConfig?.geomType ?? "").replace(/^Multi/, '').replace(/Z$/, '');
    return editConfig?.geomType && !['Point', 'LineString', 'Polygon'].includes(simpleGeomType);
};

export function isEditLocked(editing, dataset, owner, contextId = owner) {
    const lock = editing.locks[dataset];
    return Boolean(lock && lock !== owner) || Object.values(editing.contexts).some(context =>
        context.changed && context.editConfig?.editDataset === dataset && context.id !== contextId
    );
}

export default function editing(state = defaultState, action) {
    switch (action.type) {
    case ACQUIRE_EDIT_LOCK:
        return {...state, locks: {...state.locks, [action.dataset]: action.owner}};
    case RELEASE_EDIT_LOCK: {
        if (state.locks[action.dataset] !== action.owner) {
            return state;
        }
        const locks = {...state.locks};
        delete locks[action.dataset];
        return {...state, locks};
    }
    case EDIT_DATASET_CHANGED: {
        const revision = state.revisions[action.dataset] ?? 0;
        const context = state.contexts[action.owner];
        const contexts = context?.editConfig?.editDataset === action.dataset
            ? {...state.contexts, [action.owner]: {...context, datasetRevision: revision + 1}}
            : state.contexts;
        return {...state, contexts, revisions: {...state.revisions, [action.dataset]: revision + 1}};
    }
    case SET_EDIT_CONTEXT: {
        const previous = state.contexts[action.contextId];
        const editConfig = Object.hasOwn(action.editContext, "editConfig") ? action.editContext.editConfig : previous?.editConfig;
        const dataset = editConfig?.editDataset;
        const revision = state.revisions[dataset] ?? 0;
        // A different pick can come from a cache populated before the last write.
        const newPick = !action.editContext.changed && action.editContext.feature?.id != null &&
            (action.editContext.feature.id !== previous?.feature?.id || previous?.editConfig?.editDataset !== dataset);
        const datasetRevision = newPick ? 0 : (
            previous?.editConfig?.editDataset === dataset && previous?.feature ? previous.datasetRevision ?? 0 : revision
        );
        if (action.editContext.changed && (datasetRevision !== revision || isEditLocked(state, dataset, action.contextId))) {
            return state;
        }
        return {
            ...state,
            contexts: {
                ...state.contexts,
                [action.contextId]: {
                    action: null,
                    feature: null,
                    changed: false,
                    mapPrefix: null,
                    editConfig: null,
                    ...state.contexts[action.contextId],
                    ...action.editContext,
                    datasetRevision: action.editContext.datasetRevision ?? datasetRevision,
                    geomNonZeroZ: checkNonZeroZ(state.contexts[action.contextId], action.editContext),
                    geomReadOnly: checkGeomReadOnly(editConfig),
                    id: action.contextId,
                    geomType: editConfig?.geomType,
                    permissions: editConfig?.permissions ?? {}
                }
            },
            currentContext: action.contextId
        };
    }
    case CLEAR_EDIT_CONTEXT: {
        const newState = {
            ...state,
            contexts: {
                ...state.contexts
            },
            currentContext: state.currentContext === action.contextId ? action.newActiveContextId : state.currentContext
        };
        delete newState.contexts[action.contextId];
        return newState;
    }
    default:
        return state;
    }
}
