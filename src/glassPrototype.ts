// Temporary wiring for the archived glass reference implementation.
// Source: docs/prototypes/glass (branch archive/glass-prototype, commit e423534c).
// Disable at runtime with localStorage.setItem("bilimusic-glass-preview", "off").
import "../docs/prototypes/glass/glass.css"
import {installGlassPreview} from "../docs/prototypes/glass/glass-runtime"

installGlassPreview()
