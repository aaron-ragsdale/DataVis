# DataVis
Explore movement and sports measurements.

[Open the studio](https://aaron-ragsdale.github.io/DataVis/)

Pick a synthetic example or import a local CSV, TSV or flat JSON array. The studio keeps the current data in memory. The built-in visualizations use native SVG, with no build step or remote chart dependencies. Select a chart in the library, assign columns, combine filters and click a mark to pin its details. Export the built-in chart to SVG or PNG. Exports include visible data and SVG tooltips.

### Build your chart

Open a chart and select a field above the preview to see available columns and sample values. For example, on a bar chart choose **One bar per** → player and **Calculation** → Count rows to compare attempts if each row is an attempt. Choose Sum and set **Bar height** to points to compare scoring. Chart settings control order, bar count, line thickness and marker size where applicable.

Tap a bar, pie or donut slice, or treemap rectangle to keep or exclude its group. The combined Other slice cannot be filtered as a single category. These filters and mappings leave the table unchanged. Undo steps back within the current static chart. Reset restores the starting view for that chart.

Add a static chart to My charts, then use Edit to work on a copy with the original data and settings. Add it again to keep both versions. The collection lives in memory until the page reloads or closes. Saved animation scenes are still frames. Export images to keep them.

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

### Numbers and multiple variables

Select **Performance · Sample** for ten synthetic weeks with scores, targets, intervals and membership flags. All views recalculate from filtered rows. Export the chart, number or current profile page using SVG or PNG.

- **Numbers** offers a single statistic, nine metric cards and a paginated Data profile. Mean, median, sum, sample SD, min and max use finite numeric observations. Counts and unique values exclude empty cells. SD requires two observations. Data profile only summarizes columns where all nonempty values are numeric. A dash indicates an unavailable statistic.
- **Multiple variables** supports multi-line, vertical and horizontal grouped bars, stacked bars and areas, a centered streamgraph, bar plus line, radar, Venn and Pearson correlation. Choose two to six columns in file order. Each category gets a mean or sum of each measure. Use comparable units on shared axes. Numerical categories are ordered by value and other categories by first appearance, with equal spacing. Stacking and radar need nonnegative inputs. Radar uses three to six axes. The combo chart uses the first selected column for bars. Correlations use paired observations and omit constant pairs.
- **Venn** accepts two or three 0/1, yes/no or true/false fields. Blank means absent. Counts are exclusive to each region. The circles are illustrative.
- **More charts** includes a pie with optional slice offset, horizontal and diverging bars, scatter with least-squares fit, pictograms, bullet graphs, Gantt charts, waterfall, pyramid and candlesticks. For Gantt use a consistent numeric scale or ISO dates. Candlesticks require low ≤ open and close ≤ high. Waterfall uses changes in source order and totals the displayed rows. Pyramid segment areas represent proportions.

Run `node test.mjs` and `node test-app.mjs` for the renderer, statistics and simulated UI checks.

### Start with a question

- Results shows summaries, counts and consistency charts including histograms and box plots. Compare groups by player, team or activity. Progress plots a measurement over time or by session. Location maps positions with or without a sport overlay.
- Animations groups matching rows by an ordered field such as session, round, date or elapsed milliseconds. Play by selects the order. Tied values share a step. Incomplete or unsupported columns are skipped. File order uses one filtered row per step. Playback uses equal intervals, independent of actual game timing.
- Track selects the measure in the purple timeline. The gray line previews later steps. Compare a single step with the previous step or select All steps so far for cumulative results. Rates change in percentage points. Missing values have no comparison. Add a scene caption, save the scene and repeat. Choose Present story in My charts to step through saved charts in order. PNG, SVG and the HTML report preserve still frames. Save before refreshing.
- Choose a sports or movement sample, or import CSV, TSV or flat JSON. For recordings, use a table of extracted measurements. The app suggests charts from the first 500 rows. Review field names, coordinate mappings and units. All charts keeps all 46 views available.
- For a recognized result column, the derived Success % field encodes known made/missed, won/lost, hit/miss, success/failure or binary results as 100 or 0. Unknown results are missing and excluded from the mean. Use mean to compare percentages. The source file stays unchanged.
- Average by X computes a mean per session from visible rows. Numeric keys and ISO dates are sorted. Other session labels follow first appearance. Filter to a player for individual progress.
- Combine filters with AND. Use two bounds on the same column for an inclusive range. Dates use YYYY-MM-DD. Changing tables resets filters. Changing questions retains manual filters.
- Edit the title, caption or applicable axis labels. Add to my charts freezes a copy of the current preset, including labels and filter notes. Download individual SVG or PNG images, or a printable HTML report of all collected charts. Reports include file names and SVG tooltips. Export before refreshing.

### ReactionTimeCV
Open a REACH! rounds JSON export or an event table with target_x, target_y, outcome and reaction_ms. The location view maps target centers onto the 960 × 540 game screen with the origin at top left. Filter by round or session to separate conditions. Uploaded files start with all rows selected.

Median and mean use positive times from hit_green events. Hit rate uses hit_green divided by hit_green plus miss_green. Red events and invalid coordinates are excluded. Hand filters may exclude misses without a recorded hand. Change Map color to compare timing, hit rate, green target counts or misses. Use larger zones for sparse rounds.

Use Target chart for individual hits and misses. Green circles beat the median of the filtered timed hits, indigo circles are at or above it and red crosses mark misses. Tap a marker for details. In rounds of up to 100 events, small leader lines separate crowded markers and times appear where space permits.

Faster or slower? compares each zone’s median to the median across all visible timed hits. The 100 ms color boundary is a visual aid. Check the counts before comparing zones. The basketball shot chart also uses green circles for makes and red crosses for misses when a shot result column is mapped.

### Animation studio

[Try the fictional Playmakers race](https://aaron-ragsdale.github.io/DataVis/?demo=playmakers). Press Play to follow eight players through nine seasons. For shot replay or 3D, select Basketball, then Animations.

- Bar chart race ranks up to eight groups. Line chart race follows the first eight groups in chronological encounter order. Choose the time field, grouping and measurement. For numeric columns, select sum or average. Ranking can put smaller values first for timed drills.
- Shot replay reveals recorded locations in order within each step. The gold ring marks the latest event. Unknown outcomes stay separate. For large datasets the last 1,200 markers are visible and totals use the entire selected window.
- 3D heat map uses a projected 8 × 8 grid. Rotate or tilt the camera. Column height shows event counts with a common scale across steps. The surface is a reference for the coordinate system. No physical depth is inferred.
- Changes between measurements are visual interpolations. File order has no elapsed time scale. Choose Chart playback for the original chart library and metric timeline.
- Save video records one silent pass in real time from the beginning using the current speed, filters and view. Keep the tab visible. Browser recording support determines WebM or MP4 availability. SVG and PNG export the current frame.

### 3D skyline and replay

[Try the skyline](https://aaron-ragsdale.github.io/DataVis/?demo=skyline). Choose Height to map any numeric column to the first 144 filtered rows. Towers rise in file order. The build stages are presentation time, independent of recorded timestamps. The floor is zero or the lowest negative value. Gray tiles indicate missing measurements. Drag to take over rotation, or use Rotate, Tilt and Auto-rotate. For an editable version, choose 3D skyline under Code workspace and run the starter.

Replay starts again after the last frame. The circular arrow restarts immediately. Switching animation templates resets playback and continues automatically if the player was running. The fictional Playmakers table has no shot coordinates. Pick the basketball sample for positional animations.

### Labels and legends

Open **Labels & legend** in the chart settings. Rename the displayed categories or series without changing column names or how rows are grouped. Clear a field to restore its original name. On supported charts, turn **Show legend** and **Label on chart** on independently. For a shot chart, try renaming Make and Miss, then select **player** under **Label points with**. Series labels appear once per group. Column labels appear wherever space allows. Filter to fewer rows to see more detail.

Bar and line races and shot replays have **Edit labels** in animation settings. Save the chart or scene after editing to capture the labels. Switching chart types resets the label choices.

### Data workspace

Open a table or sample, then choose **Data workspace**. Start with all rows, use the current chart's filtered rows, or create a blank table. Edit cells directly, add or delete rows, and use the operation menu to clean, rename, add, drop or calculate columns. Undo restores up to 15 steps with a smaller history for large tables. Switching sources replaces the draft. **Save & visualize** makes a separate table in **My data** for this tab. Download CSV before refreshing. CSV prefixes text that could trigger spreadsheet formulas with an apostrophe.

**Try a walkthrough** loads practice data and fills in the first operation. The chart guide lists useful fields and cleaning tips. Formulas use square brackets, arithmetic, parentheses, powers, round, sqrt, abs and natural log. For example, to calculate effective field goal percentage from player totals, use 100 * ([field goals made] + 0.5 * [three pointers made]) / [field goals attempted]. Use consistent units. Missing inputs and invalid math leave blanks. Grouped summaries replace the working copy with one row per group, skipping blank groups and unusable measurements.

Linear regression fits one predictor with an intercept on complete numeric pairs. Predictions are provided wherever X is valid. Residuals require an observed Y. The fit summary shows the equation, R² and exclusions. Calculations are snapshots and do not update when inputs change. Use Undo or calculate again with fresh names.

Run node test-prepare.mjs for table operations and node test-app.mjs for guided chart flows.

### Add a calculated column

Open the [Data workspace](https://aaron-ragsdale.github.io/DataVis/#data) or use the button beside My data. This full-page view shares the current tab's datasets. Use Back to charts to leave a draft and reopen it with the same source. Switching datasets or refreshing replaces that draft.

Choose **＋ Add column → Formula**, name your stat, then insert columns and operators or type an equation. For the Basketball sample, try `[points] * [Success %] / 100`. The preview uses the first three rows on the current page. Click **Create calculated column** to apply it to the entire table. Use **Type values** for manual entry. Click any table cell to edit it. Select **Save & visualize** to open the copy in Charts.

### Game box scores

[Open a basketball box score](https://aaron-ragsdale.github.io/DataVis/?demo=boxscore)

Choose **Create box score** beside the chart picker to summarize the current filtered table. Or open the [Data workspace](https://aaron-ragsdale.github.io/DataVis/#data), choose a sport under **Enter sports stats**, and start a blank score sheet. Add rows, then choose **Create box score** above the table. Use a unique game or match ID. With no ID column the table represents a single game.

- **Basketball shots** uses one attempt per row. Enter game, quarter, team, player, result (Made or Miss) and shot value in points. Only makes score. A missing value on a make leaves that point total unknown. Shot % includes all recorded attempts. 3PM and 3PA require shot values on misses as well.
- **Basketball** accepts player totals for each quarter or the entire game. Enter makes, misses and actual points earned. Include zeros where appropriate. Never mix game totals with the period rows they summarize. Shooting percentage uses combined counts. The sample includes six games with four quarters each.
- **Football**, **Soccer** and **Tennis** use quarters, halves and sets. Choose **Other** for custom columns. Check the field mappings and use **More stats to total** to choose additive measures. Exclude rates, IDs and cumulative snapshots. Event counts show up to eight distinct event types per game.

Select a game above the visualization. Save the score sheet as SVG or PNG, or use **Game CSV** for player totals (team totals if there are no players). **Edit totals · all games** opens a separate table with one row per player per team per game, avoiding duplicate subtotals. Run node test-scores.mjs for scoring checks.

### 3D sports replays

Open Animations, select a template and press Play. These adaptations of the supplied shot arcs, football throws and tennis rallies use the shared timeline, drag rotation, tilt, auto-rotation, filters, captions, frame downloads and video recorder. The examples use invented data. The animation uses file order and illustrative heights, bounces and timing. It does not reconstruct measured ball flight.

| Example | Data in file order | Native coordinates, width × length |
| --- | --- | --- |
| [3D shot arcs](https://aaron-ragsdale.github.io/DataVis/?demo=arcs) | One row per shot, X and Y at release, optional outcome | 50 × 47 feet |
| [3D football throws](https://aaron-ragsdale.github.io/DataVis/?demo=throws) | One row per pass, start X/Y, end X/Y, optional completion | 53⅓ × 120 yards |
| [3D tennis rallies](https://aaron-ragsdale.github.io/DataVis/?demo=rallies) | One X/Y pair per hit. Use a rally or point ID to separate exchanges. | 36 × 78 feet |

Select the columns in Animation settings. X runs across the short dimension, Y runs down the long dimension from the top baseline or end line. Built-in samples automatically swap their landscape coordinates. Uploads default to 0–1 or 0–100. Select native units for physical measurements. Missing or out-of-range coordinates are skipped. A missing hit or filtered gap breaks the tennis path. With no rally ID, contiguous hits within a match and set are treated as one rally.

At 1×, shots launch every 180 ms, throws every 350 ms and tennis balls travel between hits in 700 ms. Green and red show known outcomes, gold indicates no classification, and tennis colors alternate. Dashed paths lead the ball and faint trails retain up to 36 prior launches. Use filters to narrow longer tables to the first 200 shots, 150 throws or 200 tennis flights. Run node test-flights.mjs and node test-app.mjs to check motion and controls.

### Animated pie and donut charts

Choose [3D pie](https://aaron-ragsdale.github.io/DataVis/?demo=pie) or [3D donut](https://aaron-ragsdale.github.io/DataVis/?demo=donut) under Animations. You can also choose **Animate slices** on a regular pie or donut to keep its fields, filters and labels. Set the category, choose count, sum or average, and use the speed selector for time per slice. Each step turns the next slice toward the front and lifts it, with the value and percentage displayed beside the chart. Drag to rotate or use Rotate and Tilt under Animation settings. Choose View → 2D · Flat to compare slices without perspective. Tap a slice or legend entry to pause there.

Shares are computed from the displayed measure. For averages, the denominator is the sum of category averages. Zero categories are omitted, and more than eight categories are shown as the seven largest plus a combined remainder. Use nonnegative values and at least two positive categories for playback. Run node test-slices.mjs and node test-app.mjs for animation checks.

### Growing line

[Play the NBA three-point example](https://aaron-ragsdale.github.io/DataVis/?demo=growing). The 47 regular-season values and five milestone labels are from the supplied growing-3pa.js example, which credits Basketball-Reference. Each point is a league average per team per game. Play advances one season every 320 ms by default. Tap the chart to restart.

Use Animations → Growing line with any table. Choose a time field or file order, a numeric measurement, and an optional milestone column. Uploads with season or year and a 3PA or FG3A field open this view automatically. Repeated times are averaged by default. Select Sum for additive measurements. Missing times or measurements are skipped. Filter to 3,000 time steps or fewer.

Each playback step takes the same duration. Horizontal distances reflect the time values. The moving dot interpolates between observations while the header reports the last observed value. Colors indicate the absolute change from the previous observation in the units of your measurement. Adjust the two thresholds under Animation settings. Run node test-growing.mjs and node test-app.mjs for checks.
