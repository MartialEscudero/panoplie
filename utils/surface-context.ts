import { createContext } from 'react';
import type { Surface } from './display-mode';

export const SurfaceContext = createContext<Surface>('popup');
