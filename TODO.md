# Backup step PRIORITY3
Backup step needs to be completely reworked. Every button needs to be displayed in a table, with an icon, and an explanation visible next to it. It's probably best to create a DRY system. The save and copy dictionary buttons need to be in the dictionary interface as well.

The section has to be per type of copy. Here is the text. N needs to be the correct number, and ICON the correct icon.

### JSON
Back up your folders and translations to a file. These tools are also in the sidebar.
ICON Export translation | DESCRIPTION
ICON Export folder | DESCRIPTION
ICON Save | DESCRIPTION

### TSV
You can save a tsv DESCRIPTION file on your computer. If you open the file you can copy-paste the data directly into columns of a spreadsheet.
ICON Save translation as TSV | DESCRIPTION
ICON Save original as TSV | DESCRIPTION
ICON Save all as TSV | DESCRIPTION
ICON Save LANG glossary as TSV | DESCRIPTION
ICON Save LANG dictionary as TSV | DESCRIPTION

### Spreadsheet
Copy the data for directly pasting into columns of a spreadsheet.
## keep google drive and google sheet instructions as they are, but make those instructions collapsed by default
ICON Copy translation to spreadsheet | DESCRIPTION
ICON Copy original to spreadsheet | DESCRIPTION
ICON Copy all to spreadsheet | DESCRIPTION
ICON Copy LANG glossary to spreadsheet | DESCRIPTION
ICON Copy LANG dictionary to spreadsheet | DESCRIPTION

# Dictionary
Dictionary rows only need one example column.
Make the dictionary view, and add word dialog wider.
It needs to take less space on desktop, so in dictionary view, make the rows minimized, showing everything that fits on one row. Also make the available languages tickable, so you can show only words of the selected languages.
When you add a word, there are so many rows, so much things, it's not user friendly. Make it more like a table, smaller fields to fit everything on one row.
Custom fields are per language translated from? Maybe, depends if it's complicated.
Can't delete empty dict, even though the ui says the dict will be created when there are words.
Importing a dictionary should be done from the same import button that already exists in the sidebar, which can import tsv file and should, if trivial, automatically differentiate translation files from dictionary files, or otherwise ask the user in a dialog.
Importing a dictionary should use the same rules as importing a project, being able to tick and select words and translations to import.


# Save Load
Before implementing this, we should decide if the current save format, both in browser and .json are optimal. Create export and import. Export should have the option to check which folders, translations and dictionaries, to export. Import should have impot everything, and also have the choice what to import, and also resolve conflicts. For translations, each differing sentence should be asked about, being able to choose which one to use (where empty by default is not selected). For dictionaries, each new row of translations are simply added to a word. Import should have checkboxes for what to import. Folders have their own checkboxes which selects all translations in the folder. Conflicts should also have buttons or checkboxes for what to do.
Actually there should be export, save and save as, which work normally. Save overwrite current file, or triggers save as if no file is selected. If there is nothing to save or export, make those buttons disabled.
Changes should be tracked, so the icon has an orange highlighted icon when not saved, and if closing browser without saving a reminder dialog shows up.

Auto file name. When exporting, if only one translation is selected, or a single whole folder, suggest a file name like following. Keep the date suffix in the end. Convert to ascii if possible. Convert spaces to minus characters. Use the title of the translation. If the translation(s) are in a folder, prefix with the folder name following the same rules, followed by _ and the title or FULL.

Save, save as are named save project and save project as

# New project PRIORITY1
In the sidebar, create a button to create a new project and clear everything (empty the db). A dialog whether to save changes first must appear when applicable.

# Local folder PRIORITY1
In the publishing data an url should be added (source text url). Here you can paste a local address, or url, with an open and copy button, so you can easily open it up in the browser. Since browser can't open links to local html files, a copy button is needed.
It seems like adding a key here breaks the whole save and database mechanism, which is stupid.

# Terms Step
Add a step with licence, on build time creating it from the licence file. The step comes after introduction.
Also add some other text to that step, stating "When using this software, your work will automatically be saved in your browser".
This step has an Accept button instead of Done.
You shouldn't need to click "start translating" or "accept" to go on to title step.
The done/accept/start translating buttons need to be in the sticky menu. You shouldn't have to scroll to go to next step.

# Step allowing PRIORITY2
Steps should be available as soon as they can. Folder, title, languages, paste the text are available from start, sentences, translation step and error check and final text are available as soon as text is pasted. The title will be a untitled-N added as title and in input.

# Rename Folder
When you click a folder, its global settings (use these settings for all X in the folder) should be available, as well as rename it. When you click the folder step, the current folder should be in the input area, and making changes there should ask if user wants to rename folder, move to that folder, or cancel. Clicking an existing other folder means move there.

# Mobile Icons
The sticky menu in the mobile takes too much space, so for mobile all buttons must be icon only. They should not wrap, but be horizontally scrollable. They should stick to the black top bar which appears on mobile and isn't used for anything.
For other screens, the sticky menu should be placed on a top navbar, on the top that is, not with transparency above.
Once the buttons stick they are allowed to take wider space than the content on large screens, so they don't wrap as aggressively as the content.
The save icon must be added in blue in all sticky menues, after the main button (accept/done/start translating), highlighted the same way as in the sidebar, as soon as there is something to save (not when there is nothing to save yet, and the icon is disabled in the sidebar).

# Sentence by sentence PRIORITY1
Each sentence by sentence needs its own copy button, both for original and translated text, on the right side of the translation, an icon. The original has an edit icon to the left of the copy icon, so that you can change the original sentence.

# Publishing data
Like languages and folder, create buttons for each publishing data that exists from before so you can just click them in (create lists in browser db so db doesn't have to be scanned all the time)

# Final text
In the final text make it so that if you hover or tap a sentence, its original appears as a title/tooltip. Comment appears too in the tooltip. In the tooltip there is also an edit button which opens up a dialog where you can edit the translation and comment. If a sentence is not completed display it in a subtly different color. If the sentence has a comment, create a subtle dotted underline. Tooltips has to be explained above the text.

# Later
# Languages
Clicking Done when a source language is written but not added removes it. Make it add it. Multiple to-languages can be added, which doesn't make sense. When a to-language is selected make its button highlighted as well as the text inserted in the input.


# Title step
When title step is minimzed, after the title, also add "Publishing data" as a text.

# Google Sheet Referneces
Google sheet should only be referenced in its own topic, in other places "copy to spreadsheet" and "save as tsv" should be changed as applicable, preferably reusing code for those two buttons.

## Bottom menu
The bottom left menu is hard coded, but should be derived from a json in another repo.

## Zip
Investigate how difficult it would be to save as .zip instead of json. In case of .zip, also some version control could be there. Like daily backups, so once a save happens on a different date than the prev a new file is created, keeping backups 7 days back in the zip.

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations
