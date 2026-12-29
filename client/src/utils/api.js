export const apiFetch = (path, options = {}) => {
    return fetch(`http://localhost:5000${path}`, {
        ...options,
        credentials: "include",
    });
};