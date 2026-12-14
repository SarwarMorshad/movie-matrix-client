// Kids profiles (matches the server's src/config/kids.js)

// Members' own movies a Kids profile may open
export const KIDS_MEMBER_GENRES = ["Animation"];

// Pages that aren't for Kids profiles (they go back to the Kids home)
export const NOT_FOR_KIDS = [/^\/admin/, /^\/add-movie$/, /^\/update-movie\//, /^\/my-collection$/, /^\/profile$/, /^\/plans$/, /^\/movies\/community$/];
