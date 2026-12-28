# DataVis
Data visualization for heterogenous data sets

[Open the studio](https://aaron-ragsdale.github.io/DataVis/)

Pick a synthetic example or import a local CSV, TSV or flat JSON array. The studio keeps the current data in memory. The built-in visualizations use native SVG, with no build step or remote chart dependencies. Select a chart in the library, assign columns, filter by an exact value and click a mark to pin its details. Export the built-in chart to SVG or PNG. Exports include visible data and SVG tooltips.

### Gallery

- Bar (count, sum or mean), numeric line and area, scatter, bubble, histogram, box plot, donut, treemap, word cloud and general count heat map.
- Basketball shot locations, density and accuracy by grid cell. Use made/miss, true/false, yes/no or 1/0. The tooltip shows makes and attempts. The half court is schematic with the hoop on the left.
- American football play locations, field heat map and mean yards by play type. Soccer has its own pitch and heat map.
- Tennis placements, heat maps and service box counts. Serve placement prefilters an exact stroke value of Serve when available. For other column names use the filter controls. Counts describe locations, not legal serves.

### Try your tennis data

```csv
stroke,x,y,speed,result
Serve,0.61,0.29,162,Winner
Serve,0.58,0.67,151,Returned
Forehand,0.88,0.36,103,Winner
```

Use x along the length of the court, y across it. Choose normalized (0–1), percent (0–100) or native units. The default origin is top left. The y origin can be flipped. Confirm units after import. Native dimensions are doubles tennis 78 × 36 ft, basketball 50 × 50 ft, American football 120 × 53⅓ yd including end zones, and soccer 105 × 68 m. Convert camera pixels or vendor-specific coordinates first. Unmapped and out-of-bounds points are excluded from court plots. Without coordinates, use categorical and numeric charts for measures like winners per player or average serve speed.

The general heat map uses the observed numeric x/y range. Each cell counts rows. Density scales independently per view. Comparisons across filters require checking the legend. Marker plots limit visible points to 3,000, heat maps use all valid rows. Box plots use nearest observation quartiles and min/max whiskers. Word clouds use raw token counts. Limits are 10 MiB, 100,000 rows and 250 columns.

### Code workspace

Expand Code workspace. Use JavaScript, D3, Observable Plot or Svelte 4 with CSS. Load a starter, edit it and run. JavaScript receives data, root, libs and named imports. Svelte receives data and libs as component props. Import versioned packages using lines like `d3=d3@7.9.0`. Browser-compatible modules only. Save code exports the source, CSS and dependency settings to JSON without attaching the current rows. Loading a saved project does not execute it. Rerun after changing data or settings.

The preview uses a sandboxed iframe without same-origin access. It is for trusted code only. Custom scripts and packages can transmit data or freeze a tab. Do not use confidential records with third-party code. Remote imports and Svelte compilation require access to esm.sh. Built-in charts do not load these libraries.

### Integration and tests

Import renderSVG from charts.mjs or enable the optional [OpenSportSense SDK module](https://github.com/aaron-ragsdale/OpenSportSense-SDK/blob/main/src/datavis.mjs). Keep SDK src/datavis-renderer.mjs identical to charts.mjs when updating the renderer. Run `node test.mjs` to check the renderer and data parser.
