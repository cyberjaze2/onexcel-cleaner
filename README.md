# Excel Cleaner

Excel Cleaner is a local MVP web app for uploading an `.xlsx` workbook, removing common hidden bloat, and downloading a cleaned copy.

## Install

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
```

## Run Locally

```bash
uvicorn main:app --reload
```

Open `http://127.0.0.1:8000` in your browser.

## Deploy To Vercel

1. Create a free Vercel account at `https://vercel.com/signup`.
2. Put this project in a GitHub repository.
3. In Vercel, choose **Add New Project** and import the GitHub repository.
4. Use these project settings:
   - Framework Preset: **Other**
   - Build Command: leave empty
   - Output Directory: leave empty
   - Install Command: leave empty unless Vercel asks for one
5. Deploy the project.
6. In the project settings, rename the project to `onexcel-cleaner` if needed. Vercel should then use `https://onexcel-cleaner.vercel.app` if that subdomain is available.

If deployment fails immediately after cloning, check that Vercel is importing the repository root that contains `main.py`, `requirements.txt`, `templates/`, `static/`, and `vercel.json`.

## Test With Sample Files

1. Create or choose an `.xlsx` file under 4MB.
2. Open the app locally.
3. Drag the workbook into the upload area or select it with **Choose File**.
4. Click **Clean Workbook**.
5. Compare the before and after file sizes.
6. Download the cleaned file, named like `originalname_cleaned.xlsx`.

For a quick test, create a workbook with formatting applied far below or far to the right of the real data range. The app should remove that excess empty-cell formatting while preserving values and normal formatting inside the used range.

## Known MVP Limitations

- Only `.xlsx` files are accepted.
- Files over 4MB are rejected so the app fits Vercel's serverless request and response size limits.
- Files are processed in a temporary folder and returned immediately. They are not stored on the server after cleaning.
- This MVP uses `openpyxl`, which is best suited for standard `.xlsx` workbooks. Complex Excel features such as advanced pivot table behavior, external connections, or unusual embedded objects should be tested carefully.
- Macros are not supported because `.xlsx` files do not contain macro projects.
- The advanced options are shown for clarity but are fixed on for the MVP.
