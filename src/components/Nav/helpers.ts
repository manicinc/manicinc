// src/components/Nav/helpers.ts

export const formatDate = (dateString: string | undefined): string => {
    if (!dateString) return 'N/A';
    try {
        const date = new Date(dateString);
        if (isNaN(date.getTime())) return dateString;
        return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
    } catch (e) { return dateString; }
};

export const generateSlug = (text: string): string => {
    if (!text) return '';
    return text.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-').replace(/-+/g, '-');
};

// Add any other shared helpers here

/** On the home page the Services link scrolls to the section itself: the browser's own hash jump lands past it. */
export const scrollToServicesOnHome = (e: { preventDefault: () => void }): void => {
    if (typeof window === 'undefined' || window.location.pathname !== '/') return;
    const el = document.getElementById('services');
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.history.replaceState(null, '', '/#services');
};
