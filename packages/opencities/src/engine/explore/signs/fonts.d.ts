import type { Context } from './drawing.js';
export type Font = {
    family: string;
    weight: number;
    file: string;
};
export type FontOptions = {
    base: string | URL;
    fontSet?: FontFaceSet;
};
type Face = 'Gothic A1' | 'Libre Baskerville' | 'Overpass' | 'Tinos' | 'Japanese' | 'Chinese';
export declare function setFont(ctx: Context, run: TextRun): void;
export type TextRun = {
    kind: 'text';
    value: string;
    size: number;
    sx: number;
    spacing: number;
    family: string;
    weight: number;
    fonts: Font[];
    width: number;
    device: boolean;
    direction: 'rtl' | 'ltr';
    ascent: number;
    descent: number;
    sy: number;
    overhang: number;
};
export declare function label(value: string, face: Face, cap: number, sx?: number, tracking?: number, generic?: boolean): TextRun;
export declare function load(fonts: Font[], { base, fontSet }: FontOptions): Promise<void>;
export declare function requireFonts(fonts: Font[], set?: FontFaceSet | undefined): void;
export {};
