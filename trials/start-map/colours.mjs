const c=await import(process.argv[2]);console.log(JSON.stringify({ends:c.FIELD_ENDS,colours:c.COLOUR_LIST}))
