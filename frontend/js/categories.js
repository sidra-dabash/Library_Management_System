// Categories Configuration

const categoriesSection = createCatalogSection({

    page: "categories",

    label: "Category",

    detailsLabel: "Description",

    detailsField: "description",

    maxLength: 80

});


// Load Categories

async function loadCategories() {

    return await categoriesSection.load();

}