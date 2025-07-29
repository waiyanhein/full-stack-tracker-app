/**
 * @notes - just to make it easier to replace localStorage with something else if needed.
 */
export const useStorage = () => {
    const getItem = (key: string) => {
        return localStorage.getItem(key);
    };

    const setItem = (key: string, value: string) => {
        localStorage.setItem(key, value);
    };

    const clear = () => {
        localStorage.clear();
    };

    return {
        getItem,
        setItem,
        clear,
    };
};
