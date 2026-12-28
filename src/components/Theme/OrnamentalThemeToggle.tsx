"use client";
import React, { useState, useEffect } from 'react';
import styles from './ThemeToggle.module.css';
import { useTheme } from '@/context/ThemeContext';

// Victorian-style SVG icons
const VictorianSunIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" xmlns="http://www.w3.org/2000/svg">
        <circle cx="12" cy="12" r="5"/>
        <line x1="12" y1="1" x2="12" y2="3"/>
        <line x1="12" y1="21" x2="12" y2="23"/>
        <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
        <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
        <line x1="1" y1="12" x2="3" y2="12"/>
        <line x1="21" y1="12" x2="23" y2="12"/>
        <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
        <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
    </svg>
);

const VictorianMoonIcon = ({ className }: { className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" xmlns="http://www.w3.org/2000/svg">
        <path
            d="M19.5 14.2A8 8 0 1 1 9.8 4.5a6.4 6.4 0 0 0 9.7 9.7z"
            fill="currentColor"
            stroke="currentColor"
            strokeLinejoin="round"
        />
        <path
            d="M17.2 4.5l.65 1.85L19.7 7l-1.85.65-.65 1.85-.65-1.85L14.7 7l1.85-.65.65-1.85z"
            fill="currentColor"
            stroke="none"
        />
    </svg>
);

interface OrnamentalThemeToggleProps {
    className?: string;
    size?: 'sm' | 'md' | 'lg';
}

export default function DirectOrnamentalThemeToggle({ className = '', size = 'md' }: OrnamentalThemeToggleProps) {
    // Use the theme context
    const { isDarkMode, toggleTheme } = useTheme();
    const [isTransitioning, setIsTransitioning] = useState<boolean>(false);
    const [mounted, setMounted] = useState<boolean>(false);

    const iconSizes = {
        sm: { button: 'w-9 h-9', icon: 'w-4 h-4' },
        md: { button: 'w-[42px] h-[42px]', icon: 'w-5 h-5' },
        lg: { button: 'w-12 h-12', icon: 'w-6 h-6' }
    };
    const { button: buttonSize, icon: iconSize } = iconSizes[size];

    // Initialize on mount
    useEffect(() => {
        setMounted(true);
    }, []);

    // Toggle theme with transition state
    const handleToggleTheme = () => {
        if (isTransitioning || !mounted) return;
        
        setIsTransitioning(true);
        
        // Use the context toggle function
        toggleTheme();
        
        // Reset transition state after animation
        setTimeout(() => {
            setIsTransitioning(false);
        }, 350);
    };

    // Render placeholder for SSR
    if (!mounted) {
        return <div className={`${buttonSize} ${styles.ornateTogglePlaceholder} ${className}`} aria-hidden="true" />;
    }

    return (
        <button
            onClick={handleToggleTheme}
            className={`${styles.ornateToggleButton} ${buttonSize} ${className} ${isTransitioning ? styles.ornateToggleTransitioning : ''}`}
            aria-label={isDarkMode ? "Switch to light mode" : "Switch to dark mode"}
            disabled={isTransitioning}
            type="button"
        >
            <div className={styles.ornateIconContainer}>
                {/* Sun Icon (Light Mode) */}
                <VictorianSunIcon
                    className={`${styles.ornateIcon} ${styles.ornateSun} ${iconSize} ${!isDarkMode ? styles.ornateIconVisible : ''}`}
                />
                {/* Moon Icon (Dark Mode) */}
                <VictorianMoonIcon
                    className={`${styles.ornateIcon} ${styles.ornateMoon} ${iconSize} ${isDarkMode ? styles.ornateIconVisible : ''}`}
                />
            </div>
        </button>
    );
}