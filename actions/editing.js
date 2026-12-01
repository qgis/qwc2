/**
 * Copyright 2017-2024 Sourcepole AG
 * All rights reserved.
 *
 * This source code is licensed under the BSD-style license found in the
 * LICENSE file in the root directory of this source tree.
 */

import editingReducer, {isEditLocked} from '../reducers/editing';
import ReducerIndex from '../reducers/index';
ReducerIndex.register("editing", editingReducer);

export const SET_EDIT_CONTEXT = 'SET_EDIT_CONTEXT';
export const CLEAR_EDIT_CONTEXT = 'CLEAR_EDIT_CONTEXT';

export function setEditContext(contextId, editContext) {
    return {
        type: SET_EDIT_CONTEXT,
        contextId: contextId,
        editContext: editContext
    };
}

export function clearEditContext(contextId, newActiveContextId = null) {
    return {
        type: CLEAR_EDIT_CONTEXT,
        contextId: contextId,
        newActiveContextId: newActiveContextId
    };
}

export const ACQUIRE_EDIT_LOCK = 'ACQUIRE_EDIT_LOCK';
export const RELEASE_EDIT_LOCK = 'RELEASE_EDIT_LOCK';
export const EDIT_DATASET_CHANGED = 'EDIT_DATASET_CHANGED';

export function acquireEditLock(dataset, owner, revision, contextId = owner) {
    return (dispatch, getState) => {
        const editing = getState().editing;
        if (!dataset || isEditLocked(editing, dataset, owner, contextId) || (editing.revisions[dataset] ?? 0) !== revision) {
            return false;
        }
        dispatch({type: ACQUIRE_EDIT_LOCK, dataset, owner});
        return true;
    };
}

export function releaseEditLock(dataset, owner) {
    return {type: RELEASE_EDIT_LOCK, dataset, owner};
}

export function editDatasetChanged(dataset, owner) {
    return {type: EDIT_DATASET_CHANGED, dataset, owner};
}
