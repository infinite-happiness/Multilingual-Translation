# Backup step
The save and copy dictionary buttons (the TSV and spreadsheet ones from the Backup step) need to be in the dictionary interface as well.

# Dictionary
Dictionary rows only need one example column.
Make the dictionary view, and add word dialog wider.
It needs to take less space on desktop, so in dictionary view, make the rows minimized, showing everything that fits on one row. Also make the available languages tickable, so you can show only words of the selected languages.
When you add a word, there are so many rows, so much things, it's not user friendly. Make it more like a table, smaller fields to fit everything on one row.
Custom fields are per language translated from? Maybe, depends if it's complicated.
Can't delete empty dict, even though the ui says the dict will be created when there are words.
Importing a dictionary should be done from the same import button that already exists in the sidebar, which can import tsv file and should, if trivial, automatically differentiate translation files from dictionary files, or otherwise ask the user in a dialog.
Importing a dictionary should use the same rules as importing a project, being able to tick and select words and translations to import.

# Terms Step
Add a step with licence, on build time creating it from the licence file. The step comes after introduction.
Also add some other text to that step, stating "When using this software, your work will automatically be saved in your browser".
This step has an Accept button instead of Done.
You shouldn't need to click "start translating" or "accept" to go on to title step.
If there is no done/accept/start make the minimize button in yellow like the done button

# Publishing data
Like languages and folder, create buttons for each publishing data that exists from before so you can just click them in (create lists in browser db so db doesn't have to be scanned all the time)

# Later
# Languages
Clicking Done when a source language is written but not added removes it. Make it add it. Multiple to-languages can be added, which doesn't make sense. When a to-language is selected make its button highlighted as well as the text inserted in the input.

# Rename Folder
When you click a folder, its global settings (use these settings for all X in the folder) should be available, as well as rename it. When you click the folder step, the current folder should be in the input area, and making changes there should ask if user wants to rename folder, move to that folder, or cancel. Clicking an existing other folder means move there.

# Title step
When title step is minimzed, in the text after the title, add "Publishing data" as a text, so the user knows where to find it

# Google Sheet Referneces
Google sheet should only be referenced in its own topic, in other places "copy to spreadsheet" and "save as tsv" should be changed as applicable, preferably reusing code for those two buttons.

## Bottom menu
The bottom left menu is hard coded, but should be derived from a json in another repo.

## Zip
Investigate how difficult it would be to save as .zip instead of json. In case of .zip, also some version control could be there. Like daily backups, so once a save happens on a different date than the prev a new file is created, keeping backups 7 days back in the zip.

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations
