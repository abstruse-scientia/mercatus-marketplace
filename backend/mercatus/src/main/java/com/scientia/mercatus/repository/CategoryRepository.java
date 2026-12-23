package com.scientia.mercatus.repository;

import com.scientia.mercatus.dto.Category.CategorySummaryDto;
import com.scientia.mercatus.entity.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category, Long> {


    Optional<Category> findByCategoryName(String categoryName);

    Optional<Category> findBySlug(String slug);

    boolean existsByCategoryNameIgnoreCase(String categoryName);

    boolean existsBySlugIgnoreCase(String slug);

    // Check if category name exists for different category id (different category) [for update]
    @Query("""
            select case when count(c) > 0 then true else false end from Category c  where lower(c.categoryName) = lower(:categoryName) and c.categoryId != :categoryId
    """)
    boolean existsByCategoryNameIgnoreCaseAndCategoryIdNot(@Param("categoryName") String categoryName, @Param("categoryId") Long categoryId);



    // Check if slug exists for different category [for updates]
    @Query("select case when count(c) > 0 then true else false end from Category c where lower(c.slug) = lower(:slug) and c.categoryId != :categoryId")
    boolean existsBySlugIgnoreCaseAndCategoryIdNot(@Param("slug") String slug, @Param("categoryId") Long categoryId);


    List<Category> findByCategoryNameContainingIgnoreCase(String categoryName);

    @Query("select count(c) from Category c")
    Long countAllCategories();


    // Get categories with product count by doing left join
    @Query("""
    select new com.scientia.mercatus.dto.Category.CategorySummaryDto(
        c.categoryId,
        c.categoryName,
        c.slug,
        cast(count(p) as int),
        min(p.primaryImageUrl)
    )
    from Category c
    left join c.products p on p.isActive = true
    group by c.categoryId, c.categoryName, c.slug
""")
    List<CategorySummaryDto> findAllWithProductCount();



    //check if category has products by querying product and checking categoryId given in parameter
    @Query("select case when count(p) > 0 then true else false end from Product p where p.category.categoryId = :categoryId")
    boolean hasProducts(@Param("categoryId") Long categoryId);


    // Count products in a category
    @Query("select count(p) from Product p where p.category.categoryId = :categoryId")
    Long countProductsInCategory(@Param("categoryId") Long categoryId);
}
