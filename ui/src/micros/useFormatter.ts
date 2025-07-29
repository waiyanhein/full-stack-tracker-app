export const useFormatter = () => {
    const toPresentableDate = (datetime: Date | string) => {
        const date = typeof datetime === "string" ? new Date(datetime) : datetime;
    
        return date.toLocaleString(undefined, {
            year: "numeric",
            month: "long",
            day: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: true,
            timeZone: "UTC",
        });
    };
    
    return {
        toPresentableDate,
    }
}