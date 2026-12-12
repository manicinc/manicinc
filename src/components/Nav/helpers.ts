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
export const scrollToServicesOnHome = (e: { preventDefault: () => void; metaKey?: boolean; ctrlKey?: boolean; shiftKey?: boolean; altKey?: boolean; button?: number }): void => {
    if (typeof window === 'undefined' || window.location.pathname !== '/') return;
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (typeof e.button === 'number' && e.button !== 0)) return; // new tab or window keeps working
    const el = document.getElementById('services');
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    if (window.location.hash !== '#services') window.history.pushState(null, '', '/#services'); // Back returns to where the visitor was
};
